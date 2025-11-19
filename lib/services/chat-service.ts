import OpenAI from "openai";
import { db } from "@/db";
import { transactions, categories, assets } from "@/db/schema/financial";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Function schemas for OpenAI function calling
const functionDefinitions = [
  {
    name: "addExpense",
    description: "Add a new expense transaction to the user's account",
    parameters: {
      type: "object",
      properties: {
        amount: {
          type: "number",
          description: "The expense amount (positive number)",
        },
        category: {
          type: "string",
          description: "The category name for this expense (e.g., 'Dining', 'Groceries', 'Transportation')",
        },
        description: {
          type: "string",
          description: "A brief description of the expense",
        },
        date: {
          type: "string",
          description: "The date of the expense in YYYY-MM-DD format. Defaults to today if not provided.",
        },
      },
      required: ["amount", "category", "description"],
    },
  },
  {
    name: "addIncome",
    description: "Add a new income transaction to the user's account",
    parameters: {
      type: "object",
      properties: {
        amount: {
          type: "number",
          description: "The income amount (positive number)",
        },
        category: {
          type: "string",
          description: "The category name for this income (e.g., 'Salary', 'Freelance', 'Investment')",
        },
        description: {
          type: "string",
          description: "A brief description of the income",
        },
        date: {
          type: "string",
          description: "The date of the income in YYYY-MM-DD format. Defaults to today if not provided.",
        },
      },
      required: ["amount", "category", "description"],
    },
  },
  {
    name: "addAsset",
    description: "Add a new asset to the user's account",
    parameters: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "The name of the asset (e.g., 'Savings Account', 'Stock Portfolio', 'Car')",
        },
        value: {
          type: "number",
          description: "The current value of the asset",
        },
        acquiredDate: {
          type: "string",
          description: "The date the asset was acquired in YYYY-MM-DD format. Optional.",
        },
      },
      required: ["name", "value"],
    },
  },
  {
    name: "getFinancialSummary",
    description: "Get a summary of the user's financial data including total income, expenses, and net balance",
    parameters: {
      type: "object",
      properties: {},
      required: [],
    },
  },
];

export async function processChatMessage(
  message: string,
  userId: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = []
): Promise<{ response: string; functionCalls?: any[] }> {
  try {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: `You are a helpful AI personal accountant assistant. Your role is to help users track their expenses, income, and assets through natural conversation. 

When users mention financial transactions, use the appropriate function calls to record them. Be friendly, concise, and confirm actions clearly. Always use the function calls when users want to add expenses, income, or assets.`,
      },
      ...conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      {
        role: "user",
        content: message,
      },
    ];

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages,
      tools: functionDefinitions.map((def) => ({
        type: "function" as const,
        function: def,
      })),
      tool_choice: "auto",
    });

    const assistantMessage = completion.choices[0]?.message;
    if (!assistantMessage) {
      throw new Error("No response from AI");
    }

    const functionCalls: any[] = [];
    let responseText = assistantMessage.content || "";

    // Process tool calls
    if (assistantMessage.tool_calls) {
      for (const toolCall of assistantMessage.tool_calls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);

        try {
          let result: any;

          switch (functionName) {
            case "addExpense":
              result = await addExpense(userId, functionArgs);
              functionCalls.push({ name: functionName, result });
              break;
            case "addIncome":
              result = await addIncome(userId, functionArgs);
              functionCalls.push({ name: functionName, result });
              break;
            case "addAsset":
              result = await addAsset(userId, functionArgs);
              functionCalls.push({ name: functionName, result });
              break;
            case "getFinancialSummary":
              result = await getFinancialSummary(userId);
              functionCalls.push({ name: functionName, result });
              break;
            default:
              result = { error: `Unknown function: ${functionName}` };
          }

          // Get a follow-up response from the AI with the function results
          const followUpCompletion = await openai.chat.completions.create({
            model: process.env.OPENAI_MODEL || "gpt-4o-mini",
            messages: [
              ...messages,
              assistantMessage,
              {
                role: "tool",
                tool_call_id: toolCall.id,
                content: JSON.stringify(result),
              },
            ],
          });

          const followUpMessage = followUpCompletion.choices[0]?.message;
          if (followUpMessage?.content) {
            responseText = followUpMessage.content;
          }
        } catch (error: any) {
          console.error(`Error executing function ${functionName}:`, error);
          functionCalls.push({
            name: functionName,
            error: error.message || "Unknown error",
          });
        }
      }
    }

    return { response: responseText, functionCalls };
  } catch (error: any) {
    console.error("Error processing chat message:", error);
    throw new Error(`Failed to process message: ${error.message}`);
  }
}

async function addExpense(userId: string, args: any) {
  const schema = z.object({
    amount: z.number().positive(),
    category: z.string().min(1),
    description: z.string().min(1),
    date: z.string().optional(),
  });

  const validated = schema.parse(args);
  const transactionDate = validated.date || new Date().toISOString().split("T")[0];

  // Find or create category
  let category = await db
    .select()
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.name, validated.category)))
    .limit(1);

  let categoryId: string;
  if (category.length === 0) {
    const newCategory = await db
      .insert(categories)
      .values({
        id: randomUUID(),
        userId,
        name: validated.category,
        type: "expense",
      })
      .returning();
    categoryId = newCategory[0].id;
  } else {
    categoryId = category[0].id;
  }

  const transaction = await db
    .insert(transactions)
    .values({
      id: randomUUID(),
      userId,
      amount: validated.amount.toString(),
      date: transactionDate,
      categoryId,
      description: validated.description,
      type: "expense",
    })
    .returning();

  return {
        success: true,
        transaction: transaction[0],
        message: `Expense of $${validated.amount} added to ${validated.category}`,
      };
}

async function addIncome(userId: string, args: any) {
  const schema = z.object({
    amount: z.number().positive(),
    category: z.string().min(1),
    description: z.string().min(1),
    date: z.string().optional(),
  });

  const validated = schema.parse(args);
  const transactionDate = validated.date || new Date().toISOString().split("T")[0];

  // Find or create category
  let category = await db
    .select()
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.name, validated.category)))
    .limit(1);

  let categoryId: string;
  if (category.length === 0) {
    const newCategory = await db
      .insert(categories)
      .values({
        id: randomUUID(),
        userId,
        name: validated.category,
        type: "income",
      })
      .returning();
    categoryId = newCategory[0].id;
  } else {
    categoryId = category[0].id;
  }

  const transaction = await db
    .insert(transactions)
    .values({
      id: randomUUID(),
      userId,
      amount: validated.amount.toString(),
      date: transactionDate,
      categoryId,
      description: validated.description,
      type: "income",
    })
    .returning();

  return {
        success: true,
        transaction: transaction[0],
        message: `Income of $${validated.amount} added to ${validated.category}`,
      };
}

async function addAsset(userId: string, args: any) {
  const schema = z.object({
    name: z.string().min(1),
    value: z.number().positive(),
    acquiredDate: z.string().optional(),
  });

  const validated = schema.parse(args);

  const asset = await db
    .insert(assets)
    .values({
      id: randomUUID(),
      userId,
      name: validated.name,
      value: validated.value.toString(),
      acquiredDate: validated.acquiredDate || undefined,
    })
    .returning();

  return {
        success: true,
        asset: asset[0],
        message: `Asset "${validated.name}" with value $${validated.value} added`,
      };
}

async function getFinancialSummary(userId: string) {
  const userTransactions = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, userId));

  const totalIncome = userTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalExpenses = userTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const userAssets = await db
    .select()
    .from(assets)
    .where(eq(assets.userId, userId));

  const totalAssets = userAssets.reduce((sum, a) => sum + parseFloat(a.value), 0);

  const netWorth = totalAssets + totalIncome - totalExpenses;

  return {
        success: true,
        summary: {
          totalIncome,
          totalExpenses,
          netBalance: totalIncome - totalExpenses,
          totalAssets,
          netWorth,
        },
      };
}

