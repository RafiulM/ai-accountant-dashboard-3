import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { auth } from '@/lib/auth';
import { db } from '@/db';
import { financialSchema } from '@/db';
import { eq, and, desc } from 'drizzle-orm';
import { z } from 'zod';

// Zod schemas for validation
const AddExpenseSchema = z.object({
  type: z.literal('expense'),
  amount: z.number().positive(),
  category: z.string().min(1),
  description: z.string().optional(),
  date: z.string().min(1), // More permissive - accepts any string, will be parsed later
});

const AddIncomeSchema = z.object({
  type: z.literal('income'),
  amount: z.number().positive(),
  category: z.string().min(1),
  description: z.string().optional(),
  date: z.string().min(1), // More permissive - accepts any string, will be parsed later
});

const AddAssetSchema = z.object({
  type: z.literal('asset'),
  name: z.string().min(1),
  assetType: z.enum(['cash', 'bank_account', 'investment', 'property', 'vehicle', 'other']),
  currentValue: z.number().positive(),
  initialValue: z.number().positive().optional(),
  purchaseDate: z.string().datetime().optional(),
  description: z.string().optional(),
});

const FinancialActionSchema = z.union([AddExpenseSchema, AddIncomeSchema, AddAssetSchema]);

// Helper function to parse flexible date formats
function parseFlexibleDate(dateString: string): string {
  const now = new Date();

  // If it's already an ISO datetime, return as-is
  if (dateString.includes('T') && dateString.includes('Z')) {
    return dateString;
  }

  // If it's just a date (YYYY-MM-DD), add time
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return `${dateString}T12:00:00Z`;
  }

  // If it's a time format like "01:37 AM" or "1:37 AM"
  const timeMatch = dateString.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1]);
    const minutes = parseInt(timeMatch[2]);
    const period = timeMatch[3].toUpperCase();

    if (period === 'PM' && hours !== 12) {
      hours += 12;
    } else if (period === 'AM' && hours === 12) {
      hours = 0;
    }

    const today = now.toISOString().split('T')[0];
    return `${today}T${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00Z`;
  }

  // Default to today if parsing fails
  return now.toISOString();
}

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Function to get or create category
async function getOrCreateCategory(
  userId: string,
  categoryName: string,
  type: 'expense' | 'income'
) {
  // First try to find existing category
  let category = await db
    .select()
    .from(financialSchema.categories)
    .where(
      and(
        eq(financialSchema.categories.userId, userId),
        eq(financialSchema.categories.name, categoryName),
        eq(financialSchema.categories.type, type)
      )
    )
    .limit(1);

  if (category.length === 0) {
    // Create new category if not found
    const newCategory = {
      id: crypto.randomUUID(),
      name: categoryName,
      type,
      userId,
      isDefault: 'false' as const,
      color: type === 'expense' ? '#ef4444' : '#22c55e',
      icon: 'circle',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const [createdCategory] = await db
      .insert(financialSchema.categories)
      .values(newCategory)
      .returning();
    
    category = [createdCategory];
  }

  return category[0];
}

// Function to add transaction
async function addTransaction(userId: string, data: z.infer<typeof AddExpenseSchema | typeof AddIncomeSchema>) {
  const category = await getOrCreateCategory(userId, data.category, data.type);

  // Parse the date flexibly
  const parsedDate = parseFlexibleDate(data.date);

  const transaction = {
    id: crypto.randomUUID(),
    userId,
    amount: data.amount.toString(),
    type: data.type,
    categoryId: category.id,
    description: data.description || null,
    date: new Date(parsedDate),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const [result] = await db
    .insert(financialSchema.transactions)
    .values(transaction)
    .returning();

  return result;
}

// Function to add asset
async function addAsset(userId: string, data: z.infer<typeof AddAssetSchema>) {
  const asset = {
    id: crypto.randomUUID(),
    userId,
    name: data.name,
    type: data.assetType,
    currentValue: data.currentValue.toString(),
    initialValue: data.initialValue?.toString() || null,
    purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
    description: data.description || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const [result] = await db
    .insert(financialSchema.assets)
    .values(asset)
    .returning();

  return result;
}

// Function to generate insights
async function generateInsights(userId: string) {
  // Get recent transactions
  const recentTransactions = await db
    .select()
    .from(financialSchema.transactions)
    .where(eq(financialSchema.transactions.userId, userId))
    .orderBy(desc(financialSchema.transactions.date))
    .limit(20);

  // Generate simple insights based on patterns
  const insights = [];

  // Calculate total expenses and income for last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentTransactions30Days = recentTransactions.filter(
    t => new Date(t.date) >= thirtyDaysAgo
  );

  const totalExpenses = recentTransactions30Days
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalIncome = recentTransactions30Days
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  // Spending trend insight
  if (totalExpenses > 0) {
    insights.push({
      id: crypto.randomUUID(),
      userId,
      type: 'spending_trend' as const,
      title: 'Monthly Spending Summary',
      content: `You've spent $${totalExpenses.toFixed(2)} in the last 30 days across ${recentTransactions30Days.filter(t => t.type === 'expense').length} transactions.`,
      priority: 'medium' as const,
      isRead: 'false' as const,
      data: JSON.stringify({ totalExpenses, transactionCount: recentTransactions30Days.filter(t => t.type === 'expense').length }),
      createdAt: new Date(),
    });
  }

  // Income vs expense comparison
  if (totalIncome > 0 && totalExpenses > 0) {
    const savingsRate = ((totalIncome - totalExpenses) / totalIncome) * 100;
    insights.push({
      id: crypto.randomUUID(),
      userId,
      type: 'income_analysis' as const,
      title: 'Savings Rate Analysis',
      content: `Your savings rate this month is ${savingsRate.toFixed(1)}%. ${savingsRate > 20 ? 'Great job!' : 'Consider reviewing your expenses to improve savings.'}`,
      priority: (savingsRate > 20 ? 'low' : 'high') as 'low' | 'high',
      isRead: 'false' as const,
      data: JSON.stringify({ savingsRate, totalIncome, totalExpenses }),
      createdAt: new Date(),
    });
  }

  // Insert insights if any
  if (insights.length > 0) {
    await db.insert(financialSchema.insights).values(insights);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify user authentication
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required and must be a string' },
        { status: 400 }
      );
    }

    // Define function schemas for OpenAI
    const functions = [
      {
        name: 'addExpense',
        description: 'Add an expense transaction',
        parameters: {
          type: 'object',
          properties: {
            amount: { type: 'number', description: 'The amount spent' },
            category: { type: 'string', description: 'The category of expense (e.g., food, transport, entertainment)' },
            description: { type: 'string', description: 'Optional description of the expense' },
            date: { type: 'string', description: 'Date when the expense occurred. Use ISO format like "2024-01-15" or "2024-01-15T01:37:00Z". If only time is provided like "01:37 AM", assume today and create proper datetime.' },
          },
          required: ['amount', 'category', 'date'],
        },
      },
      {
        name: 'addIncome',
        description: 'Add an income transaction',
        parameters: {
          type: 'object',
          properties: {
            amount: { type: 'number', description: 'The amount received' },
            category: { type: 'string', description: 'The source of income (e.g., salary, freelance, investment)' },
            description: { type: 'string', description: 'Optional description of the income' },
            date: { type: 'string', description: 'Date when the income was received. Use ISO format like "2024-01-15" or "2024-01-15T01:37:00Z". If only time is provided like "01:37 AM", assume today and create proper datetime.' },
          },
          required: ['amount', 'category', 'date'],
        },
      },
      {
        name: 'addAsset',
        description: 'Add an asset to track',
        parameters: {
          type: 'object',
          properties: {
            name: { type: 'string', description: 'Name of the asset' },
            assetType: { 
              type: 'string', 
              enum: ['cash', 'bank_account', 'investment', 'property', 'vehicle', 'other'],
              description: 'Type of asset' 
            },
            currentValue: { type: 'number', description: 'Current value of the asset' },
            initialValue: { type: 'number', description: 'Initial value when purchased (optional)' },
            purchaseDate: { type: 'string', description: 'Date when asset was purchased (optional)' },
            description: { type: 'string', description: 'Optional description of the asset' },
          },
          required: ['name', 'assetType', 'currentValue'],
        },
      },
    ];

    // Get current date for system prompt
    const currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    const currentTime = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are a helpful AI accountant assistant. You help users track their financial transactions, income, expenses, and assets.

When users describe financial activities, extract the relevant information and use the appropriate function:
- Use addExpense for spending money
- Use addIncome for receiving money
- Use addAsset for tracking valuable items they own

IMPORTANT DATE HANDLING:
- Current date is: ${currentDate}
- Current time is: ${currentTime}
- If the user mentions a specific time like "01:37 AM" or "1:37 PM", assume they mean today (${currentDate}) at that time and format as "${currentDate}T01:37:00Z"
- If the user says "today" or doesn't specify a date, use the current date: ${currentDate}
- If the user mentions "yesterday", use: ${new Date(Date.now() - 86400000).toISOString().split('T')[0]}
- If the user mentions "tomorrow", use: ${new Date(Date.now() + 86400000).toISOString().split('T')[0]}
- Always provide a proper ISO datetime string for the date field (YYYY-MM-DDTHH:MM:SSZ)

Always be friendly and confirm when you've successfully recorded something.`,
        },
        {
          role: 'user',
          content: message,
        },
      ],
      functions,
      function_call: 'auto',
      temperature: 0.3,
    });

    const choice = completion.choices[0];
    let responseText = '';
    const functionResults = [];

    // Process function calls if any
    if (choice.message.function_call) {
      const functionName = choice.message.function_call.name;
      const functionArgs = JSON.parse(choice.message.function_call.arguments);

      try {
        let result;

        switch (functionName) {
          case 'addExpense':
            const expenseData = AddExpenseSchema.parse({
              ...functionArgs,
              type: 'expense',
            });
            result = await addTransaction(session.user.id, expenseData);
            responseText = `✅ Added expense: $${functionArgs.amount} for ${functionArgs.category}${functionArgs.description ? ` - ${functionArgs.description}` : ''}`;
            functionResults.push({ type: 'expense', data: result });
            break;

          case 'addIncome':
            const incomeData = AddIncomeSchema.parse({
              ...functionArgs,
              type: 'income',
            });
            result = await addTransaction(session.user.id, incomeData);
            responseText = `✅ Added income: $${functionArgs.amount} from ${functionArgs.category}${functionArgs.description ? ` - ${functionArgs.description}` : ''}`;
            functionResults.push({ type: 'income', data: result });
            break;

          case 'addAsset':
            const assetData = AddAssetSchema.parse({
              ...functionArgs,
              type: 'asset',
            });
            result = await addAsset(session.user.id, assetData);
            responseText = `✅ Added asset: ${functionArgs.name} valued at $${functionArgs.currentValue}`;
            functionResults.push({ type: 'asset', data: result });
            break;

          default:
            throw new Error(`Unknown function: ${functionName}`);
        }

        // Generate insights after adding data
        await generateInsights(session.user.id);

      } catch (error) {
        console.error('Error executing function:', error);
        responseText = `❌ Sorry, I had trouble processing that. ${error instanceof Error ? error.message : 'Please try again.'}`;
      }
    } else {
      // No function call, just return the AI response
      responseText = choice.message.content || "I'm here to help you track your finances! You can tell me about expenses, income, or assets you want to record.";
    }

    return NextResponse.json({
      response: responseText,
      functionResults,
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}