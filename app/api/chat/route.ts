import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions } from "@/db/schema/transactions";
import { openai } from "@ai-sdk/openai";
import { streamText, tool, jsonSchema } from "ai";
import { v4 as uuidv4 } from "uuid";
import { eq, gte, and } from "drizzle-orm";

type TransactionToolInput = {
  amount: number;
  category?: string;
  description?: string;
  date?: string;
};

type FinancialSummaryInput = {
  period?: "week" | "month" | "year" | "all";
};

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    
    if (!session?.user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized. Please sign in." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return new Response(
        JSON.stringify({ error: "OpenAI API key is not configured" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Invalid request: messages array is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const tools = {
      addExpense: tool({
        description: "Add an expense transaction to the database",
        inputSchema: jsonSchema<TransactionToolInput>({
            type: "object",
            properties: {
              amount: {
                type: "number",
                description: "The expense amount (positive number)",
              },
              category: {
                type: "string",
                description: "Category of the expense (e.g., Food, Transportation, Utilities)",
              },
              description: {
                type: "string",
                description: "Description of the expense",
              },
              date: {
                type: "string",
                description: "Date of the expense in ISO format (YYYY-MM-DD). Defaults to today if not provided",
              },
            },
            required: ["amount"],
          }),
          execute: async ({
            amount,
            category,
            description,
            date,
          }: TransactionToolInput) => {
            const transactionDate = date ? new Date(date) : new Date();
            
            await db.insert(transactions).values({
              id: uuidv4(),
              userId: session.user.id,
              type: "expense",
              amount: amount.toString(),
              category: category || "Uncategorized",
              description: description || "",
              date: transactionDate,
            });

            return {
              success: true,
              message: `Added expense of $${amount.toFixed(2)}${category ? ` in category ${category}` : ""}${description ? `: ${description}` : ""}`,
            };
          },
        }),
      addIncome: tool({
        description: "Add an income transaction to the database",
        inputSchema: jsonSchema<TransactionToolInput>({
            type: "object",
            properties: {
              amount: {
                type: "number",
                description: "The income amount (positive number)",
              },
              category: {
                type: "string",
                description: "Category of the income (e.g., Salary, Freelance, Investment)",
              },
              description: {
                type: "string",
                description: "Description of the income",
              },
              date: {
                type: "string",
                description: "Date of the income in ISO format (YYYY-MM-DD). Defaults to today if not provided",
              },
            },
            required: ["amount"],
          }),
          execute: async ({
            amount,
            category,
            description,
            date,
          }: TransactionToolInput) => {
            const transactionDate = date ? new Date(date) : new Date();
            
            await db.insert(transactions).values({
              id: uuidv4(),
              userId: session.user.id,
              type: "income",
              amount: amount.toString(),
              category: category || "Uncategorized",
              description: description || "",
              date: transactionDate,
            });

            return {
              success: true,
              message: `Added income of $${amount.toFixed(2)}${category ? ` in category ${category}` : ""}${description ? `: ${description}` : ""}`,
            };
          },
        }),
      addAsset: tool({
        description: "Add an asset transaction to the database",
        inputSchema: jsonSchema<TransactionToolInput>({
            type: "object",
            properties: {
              amount: {
                type: "number",
                description: "The asset value (positive number)",
              },
              category: {
                type: "string",
                description: "Category of the asset (e.g., Real Estate, Stocks, Savings)",
              },
              description: {
                type: "string",
                description: "Description of the asset",
              },
              date: {
                type: "string",
                description: "Date of the asset in ISO format (YYYY-MM-DD). Defaults to today if not provided",
              },
            },
            required: ["amount"],
          }),
          execute: async ({
            amount,
            category,
            description,
            date,
          }: TransactionToolInput) => {
            const transactionDate = date ? new Date(date) : new Date();
            
            await db.insert(transactions).values({
              id: uuidv4(),
              userId: session.user.id,
              type: "asset",
              amount: amount.toString(),
              category: category || "Uncategorized",
              description: description || "",
              date: transactionDate,
            });

            return {
              success: true,
              message: `Added asset of $${amount.toFixed(2)}${category ? ` in category ${category}` : ""}${description ? `: ${description}` : ""}`,
            };
          },
        }),
      getFinancialSummary: tool({
        description: "Get a summary of financial data including total income, expenses, and net worth",
        inputSchema: jsonSchema<FinancialSummaryInput>({
            type: "object",
            properties: {
              period: {
                type: "string",
                enum: ["week", "month", "year", "all"],
                description: "Time period for the summary",
              },
            },
            required: [],
          }),
          execute: async ({ period = "all" }: FinancialSummaryInput) => {
            const now = new Date();
            let startDate: Date | null = null;

            if (period === "week") {
              startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            } else if (period === "month") {
              startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            } else if (period === "year") {
              startDate = new Date(now.getFullYear(), 0, 1);
            }

            const allTransactions = startDate
              ? await db
                  .select()
                  .from(transactions)
                  .where(
                    and(
                      eq(transactions.userId, session.user.id),
                      gte(transactions.date, startDate)
                    )
                  )
              : await db
                  .select()
                  .from(transactions)
                  .where(eq(transactions.userId, session.user.id));

            let totalIncome = 0;
            let totalExpenses = 0;
            let totalAssets = 0;

            allTransactions.forEach((t) => {
              const amount = parseFloat(t.amount);
              if (t.type === "income") {
                totalIncome += amount;
              } else if (t.type === "expense") {
                totalExpenses += amount;
              } else if (t.type === "asset") {
                totalAssets += amount;
              }
            });

            const netWorth = totalIncome - totalExpenses + totalAssets;

            return {
              totalIncome: totalIncome.toFixed(2),
              totalExpenses: totalExpenses.toFixed(2),
              totalAssets: totalAssets.toFixed(2),
              netWorth: netWorth.toFixed(2),
              period,
            };
          },
        }),
    };

    if (process.env.NODE_ENV !== "production") {
      for (const [name, def] of Object.entries(tools) as Array<[string, any]>) {
        console.debug(`tool schema [${name}]`, def?.inputSchema?.jsonSchema);
      }
    }

    const currentDate = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD
    const currentDateTime = new Date().toLocaleString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });

    const result = streamText({
      model: openai("gpt-4o-mini"),
      messages,
      tools,
      system: `You are a helpful AI accountant assistant. Your role is to help users track their finances by:
1. Understanding natural language descriptions of financial transactions
2. Extracting relevant information (amount, type, category, description, date)
3. Using the appropriate function to add transactions to the database
4. Providing insights and recommendations based on their financial data

Current Date: ${currentDateTime}
Current Date (ISO format): ${currentDate}

When users describe transactions, be proactive in:
- Identifying if it's an expense, income, or asset
- Suggesting appropriate categories
- Asking for clarification if information is missing
- Providing helpful financial insights and recommendations
- Using the current date as the default when users don't specify a date for transactions

Always be friendly, professional, and helpful.`,
    });

    // Use toUIMessageStreamResponse for data stream format compatibility
    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    
    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("Unauthorized")) {
        return new Response(
          JSON.stringify({ error: "Unauthorized. Please sign in." }),
          { status: 401, headers: { "Content-Type": "application/json" } }
        );
      }
      
      if (error.message.includes("API key") || error.message.includes("OpenAI")) {
        return new Response(
          JSON.stringify({ error: "AI service configuration error. Please contact support." }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }
    
    return new Response(
      JSON.stringify({ error: "Internal server error. Please try again later." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
