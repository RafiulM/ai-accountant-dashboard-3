import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { db } from '@/db';
import { categories, assets, transactions } from '@/db/schema/financial';
import { auth } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const AddTransactionSchema = z.object({
  type: z.enum(['expense', 'income']),
  amount: z.number(),
  description: z.string().optional(),
  categoryName: z.string(),
  date: z.string().optional(),
});

const AddCategorySchema = z.object({
  name: z.string(),
  type: z.enum(['expense', 'income']),
});

const AddAssetSchema = z.object({
  name: z.string(),
  value: z.number(),
  acquiredDate: z.string(),
});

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

    // Get user's existing categories for context
    const userCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, session.user.id));

    const userAssets = await db
      .select()
      .from(assets)
      .where(eq(assets.userId, session.user.id));

    const functions = [
      {
        name: 'addTransaction',
        description: 'Add a new financial transaction (expense or income)',
        parameters: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['expense', 'income'],
              description: 'The type of transaction',
            },
            amount: {
              type: 'number',
              description: 'The amount of money',
            },
            description: {
              type: 'string',
              description: 'Description of the transaction',
            },
            categoryName: {
              type: 'string',
              description: 'The category name for this transaction',
            },
            date: {
              type: 'string',
              description: 'The date of the transaction (YYYY-MM-DD format). If not provided, use today.',
            },
          },
          required: ['type', 'amount', 'categoryName'],
        },
      },
      {
        name: 'addCategory',
        description: 'Add a new category for transactions',
        parameters: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'The name of the category',
            },
            type: {
              type: 'string',
              enum: ['expense', 'income'],
              description: 'The type of category',
            },
          },
          required: ['name', 'type'],
        },
      },
      {
        name: 'addAsset',
        description: 'Add a new asset to track',
        parameters: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'The name of the asset',
            },
            value: {
              type: 'number',
              description: 'The current value of the asset',
            },
            acquiredDate: {
              type: 'string',
              description: 'The date when the asset was acquired (YYYY-MM-DD format)',
            },
          },
          required: ['name', 'value', 'acquiredDate'],
        },
      },
    ];

    const systemPrompt = `You are a personal AI accountant assistant. Help users track their expenses, income, and assets through natural language conversation.

Current user categories:
${userCategories.map(cat => `- ${cat.name} (${cat.type})`).join('\n')}

Current user assets:
${userAssets.map(asset => `- ${asset.name}: $${asset.value} (acquired ${asset.acquiredDate})`).join('\n')}

When users mention transactions, try to categorize them using existing categories if possible. If no suitable category exists, you can create a new one.

Guidelines:
- Always ask for clarification if the transaction details are unclear
- Use today's date if no date is specified
- Be helpful and provide confirmations when adding data
- If you need to create a new category, choose an appropriate name based on the description
- Handle common expense categories like: Food, Transportation, Entertainment, Shopping, Bills, Healthcare, Education
- Handle common income categories like: Salary, Freelance, Investment, Business

Date format: Use YYYY-MM-DD format. Today's date is ${new Date().toISOString().split('T')[0]}.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message },
      ],
      functions,
      function_call: 'auto',
      temperature: 0.7,
    });

    const responseMessage = completion.choices[0].message;

    if (responseMessage.function_call) {
      const functionName = responseMessage.function_call.name;
      const functionArgs = JSON.parse(responseMessage.function_call.arguments);

      let result;
      let responseText = '';

      try {
        switch (functionName) {
          case 'addTransaction': {
            const validatedArgs = AddTransactionSchema.parse(functionArgs);
            
            // Find or create category
            let category = userCategories.find(
              cat => cat.name.toLowerCase() === validatedArgs.categoryName.toLowerCase()
            );

            if (!category) {
              // Create new category
              const [newCategory] = await db.insert(categories).values({
                userId: session.user.id,
                name: validatedArgs.categoryName,
                type: validatedArgs.type,
              }).returning();
              category = newCategory;
              responseText = `Created new category "${validatedArgs.categoryName}" and `;
            }

            // Add transaction
            const transactionDate = validatedArgs.date || new Date().toISOString().split('T')[0];
            const [newTransaction] = await db.insert(transactions).values({
              userId: session.user.id,
              amount: validatedArgs.amount.toString(),
              type: validatedArgs.type,
              date: new Date(transactionDate),
              description: validatedArgs.description,
              categoryId: category.id,
            }).returning();

            responseText += `Added ${validatedArgs.type} of $${validatedArgs.amount} to "${category.name}"${validatedArgs.description ? ` (${validatedArgs.description})` : ''} on ${transactionDate}.`;
            result = { transaction: newTransaction, category };
            break;
          }

          case 'addCategory': {
            const validatedArgs = AddCategorySchema.parse(functionArgs);
            const [newCategory] = await db.insert(categories).values({
              userId: session.user.id,
              name: validatedArgs.name,
              type: validatedArgs.type,
            }).returning();

            responseText = `Created new ${validatedArgs.type} category "${validatedArgs.name}".`;
            result = { category: newCategory };
            break;
          }

          case 'addAsset': {
            const validatedArgs = AddAssetSchema.parse(functionArgs);
            const [newAsset] = await db.insert(assets).values({
              userId: session.user.id,
              name: validatedArgs.name,
              value: validatedArgs.value.toString(),
              acquiredDate: new Date(validatedArgs.acquiredDate),
            }).returning();

            responseText = `Added asset "${validatedArgs.name}" valued at $${validatedArgs.value}, acquired on ${validatedArgs.acquiredDate}.`;
            result = { asset: newAsset };
            break;
          }

          default:
            throw new Error(`Unknown function: ${functionName}`);
        }

        return NextResponse.json({
          response: responseText,
          functionCall: {
            name: functionName,
            args: functionArgs,
            result,
          },
        });

      } catch (error) {
        console.error('Function execution error:', error);
        return NextResponse.json({
          response: `Sorry, I encountered an error while processing your request: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error: true,
        }, { status: 500 });
      }
    }

    // Return regular chat response if no function call
    return NextResponse.json({
      response: responseMessage.content || 'I understand. How can I help you track your finances?',
    });

  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
