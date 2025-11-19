import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { z } from 'zod';
import { db } from '@/db';
import { transactions, transactionCategories, assets } from '@/db/schema/financial';
import { auth } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Define function schemas for the AI
const addExpenseSchema = z.object({
  amount: z.number(),
  description: z.string(),
  category: z.string().optional(),
  date: z.string().optional(),
});

const addIncomeSchema = z.object({
  amount: z.number(),
  description: z.string(),
  category: z.string().optional(),
  date: z.string().optional(),
});

const addAssetSchema = z.object({
  name: z.string(),
  type: z.enum(['real_estate', 'vehicle', 'investment', 'other']),
  currentValue: z.number(),
  purchaseValue: z.number().optional(),
  purchaseDate: z.string().optional(),
  description: z.string().optional(),
});

const getFinancialSummarySchema = z.object({});

const getTransactionsSchema = z.object({
  limit: z.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

// Helper function to create or get category
async function createOrGetCategory(userId: string, name: string, type: 'expense' | 'income') {
  let category = await db.select()
    .from(transactionCategories)
    .where(and(
      eq(transactionCategories.userId, userId),
      eq(transactionCategories.name, name),
      eq(transactionCategories.type, type)
    ))
    .limit(1);

  if (category.length === 0) {
    const newCategory = {
      id: nanoid(),
      name,
      type,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await db.insert(transactionCategories).values(newCategory);
    category = [newCategory];
  }

  return category[0];
}

// Function implementations
async function addExpense(userId: string, args: z.infer<typeof addExpenseSchema>) {
  const validated = addExpenseSchema.parse(args);
  
  const category = await createOrGetCategory(
    userId, 
    validated.category || 'General Expense', 
    'expense'
  );

  const transaction = {
    id: nanoid(),
    amount: validated.amount.toString(),
    description: validated.description,
    type: 'expense' as const,
    categoryId: category.id,
    userId,
    date: validated.date ? new Date(validated.date) : new Date(),
  };

  await db.insert(transactions).values(transaction);
  
  return {
    success: true,
    message: `Added expense of $${validated.amount} for "${validated.description}"`,
    transaction: {
      ...transaction,
      amount: parseFloat(transaction.amount),
    },
  };
}

async function addIncome(userId: string, args: z.infer<typeof addIncomeSchema>) {
  const validated = addIncomeSchema.parse(args);
  
  const category = await createOrGetCategory(
    userId, 
    validated.category || 'General Income', 
    'income'
  );

  const transaction = {
    id: nanoid(),
    amount: validated.amount.toString(),
    description: validated.description,
    type: 'income' as const,
    categoryId: category.id,
    userId,
    date: validated.date ? new Date(validated.date) : new Date(),
  };

  await db.insert(transactions).values(transaction);
  
  return {
    success: true,
    message: `Added income of $${validated.amount} for "${validated.description}"`,
    transaction: {
      ...transaction,
      amount: parseFloat(transaction.amount),
    },
  };
}

async function addAsset(userId: string, args: z.infer<typeof addAssetSchema>) {
  const validated = addAssetSchema.parse(args);
  
  const asset = {
    id: nanoid(),
    name: validated.name,
    type: validated.type,
    currentValue: validated.currentValue.toString(),
    purchaseValue: validated.purchaseValue?.toString(),
    purchaseDate: validated.purchaseDate ? new Date(validated.purchaseDate) : null,
    description: validated.description,
    userId,
  };

  await db.insert(assets).values(asset);
  
  return {
    success: true,
    message: `Added asset "${validated.name}" with value $${validated.currentValue}`,
    asset: {
      ...asset,
      currentValue: parseFloat(asset.currentValue),
      purchaseValue: asset.purchaseValue ? parseFloat(asset.purchaseValue) : null,
    },
  };
}

async function getFinancialSummary(userId: string) {
  const userTransactions = await db.select()
    .from(transactions)
    .where(eq(transactions.userId, userId));

  const userAssets = await db.select()
    .from(assets)
    .where(eq(assets.userId, userId));

  const totalIncome = userTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalExpenses = userTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalAssets = userAssets
    .reduce((sum, a) => sum + parseFloat(a.currentValue), 0);

  const netBalance = totalIncome - totalExpenses + totalAssets;

  return {
    totalIncome,
    totalExpenses,
    totalAssets,
    netBalance,
    transactionCount: userTransactions.length,
    assetCount: userAssets.length,
  };
}

async function getTransactions(userId: string, args: z.infer<typeof getTransactionsSchema>) {
  const validated = getTransactionsSchema.parse(args);
  
  const baseQuery = db.select()
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(transactions.date)
    .limit(validated.limit || 50);

  const userTransactions = await baseQuery;
  
  return {
    transactions: userTransactions.map(t => ({
      ...t,
      amount: parseFloat(t.amount),
    })),
  };
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    // Define the functions available to the AI
    const functions = [
      {
        name: 'addExpense',
        description: 'Add a new expense transaction',
        parameters: addExpenseSchema,
      },
      {
        name: 'addIncome',
        description: 'Add a new income transaction',
        parameters: addIncomeSchema,
      },
      {
        name: 'addAsset',
        description: 'Add a new asset',
        parameters: addAssetSchema,
      },
      {
        name: 'getFinancialSummary',
        description: 'Get a summary of financial data',
        parameters: getFinancialSummarySchema,
      },
      {
        name: 'getTransactions',
        description: 'Get list of transactions',
        parameters: getTransactionsSchema,
      },
    ];

    // Call OpenAI with function calling
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are a helpful AI accountant assistant. You can help users track their expenses, income, and assets. 
          When users mention financial transactions, extract the relevant information and use the appropriate function.
          Always be helpful and provide clear summaries of actions taken.
          Dates should be in YYYY-MM-DD format if specified, otherwise use today's date.`
        },
        {
          role: 'user',
          content: message,
        },
      ],
      functions: functions.map(f => ({
        name: f.name,
        description: f.description,
        parameters: zodToJsonSchema(f.parameters),
      })),
      function_call: 'auto',
    });

    const choice = completion.choices[0];
    const messageResponse = choice.message;

    // Handle function calls
    if (messageResponse.function_call) {
      const functionName = messageResponse.function_call.name;
      const functionArgs = JSON.parse(messageResponse.function_call.arguments);

      let result;
      switch (functionName) {
        case 'addExpense':
          result = await addExpense(session.user.id, functionArgs);
          break;
        case 'addIncome':
          result = await addIncome(session.user.id, functionArgs);
          break;
        case 'addAsset':
          result = await addAsset(session.user.id, functionArgs);
          break;
        case 'getFinancialSummary':
          result = await getFinancialSummary(session.user.id);
          break;
        case 'getTransactions':
          result = await getTransactions(session.user.id, functionArgs);
          break;
        default:
          throw new Error(`Unknown function: ${functionName}`);
      }

      // Get a follow-up response from the AI
      const followUpCompletion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI accountant assistant. Provide a friendly response based on the function result.'
          },
          {
            role: 'user',
            content: message,
          },
          messageResponse,
          {
            role: 'function',
            name: functionName,
            content: JSON.stringify(result),
          },
        ],
      });

      return NextResponse.json({
        response: followUpCompletion.choices[0].message.content,
        data: result,
      });
    }

    // Return the AI response if no function was called
    return NextResponse.json({
      response: messageResponse.content,
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to convert Zod schema to JSON schema
function zodToJsonSchema(schema: z.ZodSchema): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  if (schema instanceof z.ZodObject) {
    const shape = schema.shape;
    for (const [key, value] of Object.entries(shape)) {
      const fieldSchema = value as z.ZodTypeAny;
      properties[key] = getFieldJsonSchema(fieldSchema);
      if (!fieldSchema.isOptional()) {
        required.push(key);
      }
    }
  }

  return {
    type: 'object',
    properties,
    required,
  };
}

function getFieldJsonSchema(fieldSchema: z.ZodTypeAny): Record<string, unknown> {
  if (fieldSchema instanceof z.ZodString) {
    return { type: 'string' };
  }
  if (fieldSchema instanceof z.ZodNumber) {
    return { type: 'number' };
  }
  if (fieldSchema instanceof z.ZodBoolean) {
    return { type: 'boolean' };
  }
  if (fieldSchema instanceof z.ZodEnum) {
    return { type: 'string', enum: fieldSchema.options };
  }
  if (fieldSchema instanceof z.ZodOptional) {
    return getFieldJsonSchema(fieldSchema.unwrap() as z.ZodTypeAny);
  }
  
  return { type: 'string' };
}
