import { openai } from "@ai-sdk/openai";
import { streamText, tool, convertToModelMessages } from "ai";
import { z } from "zod";
import { db, transactions, categories, budgets, recurringTransactions } from "@/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return new Response("Unauthorized", { status: 401 });
    }

    const { messages } = await req.json();
    const userId = session.user.id;

    const result = streamText({
      model: openai("gpt-4-turbo"),
      messages: convertToModelMessages(messages),
      system: `You are a helpful AI personal accountant. You help users track their expenses, income, assets, and budgets through natural conversation.

When users mention transactions, extract:
- Amount (always as a positive number)
- Type (expense or income)
- Date (default to today if not mentioned)
- Category (or ask if unclear)
- Description

Be conversational and friendly. Confirm actions after completing them. If information is missing, ask clarifying questions.

Today's date is ${new Date().toISOString().split('T')[0]}.`,
      tools: {
        addTransaction: tool({
          description: "Add a new expense or income transaction",
          inputSchema: z.object({
            amount: z.number().positive().describe("The amount of money"),
            type: z.enum(["expense", "income"]).describe("Whether this is an expense or income"),
            date: z.string().describe("The date of the transaction in YYYY-MM-DD format"),
            categoryName: z.string().describe("The category name (e.g., 'Food', 'Salary', 'Transportation')"),
            description: z.string().optional().describe("Optional description or notes"),
          }),
          execute: async ({ amount, type, date, categoryName, description }: { amount: number; type: "expense" | "income"; date: string; categoryName: string; description?: string }) => {
            // Find or create category
            let category = await db.query.categories.findFirst({
              where: and(
                eq(categories.userId, userId),
                eq(categories.name, categoryName),
                eq(categories.type, type)
              ),
            });

            if (!category) {
              const [newCategory] = await db.insert(categories).values({
                userId,
                name: categoryName,
                type,
              }).returning();
              category = newCategory;
            }

            // Insert transaction
            const [transaction] = await db.insert(transactions).values({
              userId,
              amount: amount.toString(),
              type,
              date,
              categoryId: category.id,
              description,
            }).returning();

            return {
              success: true,
              transaction: {
                id: transaction.id,
                amount: transaction.amount,
                type: transaction.type,
                date: transaction.date,
                category: categoryName,
                description: transaction.description,
              },
            };
          },
        }),

        createBudget: tool({
          description: "Create a budget for a specific category and time period",
          inputSchema: z.object({
            categoryName: z.string().describe("The category to budget for"),
            amount: z.number().positive().describe("The budget amount"),
            period: z.enum(["weekly", "monthly", "quarterly", "yearly"]).describe("The budget period"),
            startDate: z.string().describe("Start date in YYYY-MM-DD format"),
          }),
          execute: async ({ categoryName, amount, period, startDate }: { categoryName: string; amount: number; period: "weekly" | "monthly" | "quarterly" | "yearly"; startDate: string }) => {
            // Find category
            const category = await db.query.categories.findFirst({
              where: and(
                eq(categories.userId, userId),
                eq(categories.name, categoryName)
              ),
            });

            if (!category) {
              return {
                success: false,
                error: `Category '${categoryName}' not found. Please create a transaction in this category first.`,
              };
            }

            // Calculate end date based on period
            const start = new Date(startDate);
            let endDate = new Date(start);
            switch (period) {
              case "weekly":
                endDate.setDate(endDate.getDate() + 7);
                break;
              case "monthly":
                endDate.setMonth(endDate.getMonth() + 1);
                break;
              case "quarterly":
                endDate.setMonth(endDate.getMonth() + 3);
                break;
              case "yearly":
                endDate.setFullYear(endDate.getFullYear() + 1);
                break;
            }

            const [budget] = await db.insert(budgets).values({
              userId,
              categoryId: category.id,
              amount: amount.toString(),
              period,
              startDate,
              endDate: endDate.toISOString().split('T')[0],
            }).returning();

            return {
              success: true,
              budget: {
                id: budget.id,
                category: categoryName,
                amount: budget.amount,
                period: budget.period,
                startDate: budget.startDate,
                endDate: budget.endDate,
              },
            };
          },
        }),

        addRecurringTransaction: tool({
          description: "Set up a recurring expense or income (like monthly bills or salary)",
          inputSchema: z.object({
            amount: z.number().positive().describe("The amount of money"),
            type: z.enum(["expense", "income"]).describe("Whether this is an expense or income"),
            categoryName: z.string().describe("The category name"),
            description: z.string().describe("Description of the recurring transaction"),
            frequency: z.enum(["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"]).describe("How often this repeats"),
            startDate: z.string().describe("When to start in YYYY-MM-DD format"),
            endDate: z.string().optional().describe("Optional end date in YYYY-MM-DD format"),
          }),
          execute: async ({ amount, type, categoryName, description, frequency, startDate, endDate }: { amount: number; type: "expense" | "income"; categoryName: string; description: string; frequency: "daily" | "weekly" | "biweekly" | "monthly" | "quarterly" | "yearly"; startDate: string; endDate?: string }) => {
            // Find or create category
            let category = await db.query.categories.findFirst({
              where: and(
                eq(categories.userId, userId),
                eq(categories.name, categoryName),
                eq(categories.type, type)
              ),
            });

            if (!category) {
              const [newCategory] = await db.insert(categories).values({
                userId,
                name: categoryName,
                type,
              }).returning();
              category = newCategory;
            }

            // Calculate next date
            const start = new Date(startDate);
            let nextDate = new Date(start);
            switch (frequency) {
              case "daily":
                nextDate.setDate(nextDate.getDate() + 1);
                break;
              case "weekly":
                nextDate.setDate(nextDate.getDate() + 7);
                break;
              case "biweekly":
                nextDate.setDate(nextDate.getDate() + 14);
                break;
              case "monthly":
                nextDate.setMonth(nextDate.getMonth() + 1);
                break;
              case "quarterly":
                nextDate.setMonth(nextDate.getMonth() + 3);
                break;
              case "yearly":
                nextDate.setFullYear(nextDate.getFullYear() + 1);
                break;
            }

            const [recurring] = await db.insert(recurringTransactions).values({
              userId,
              amount: amount.toString(),
              type,
              categoryId: category.id,
              description,
              frequency,
              startDate,
              endDate: endDate || null,
              nextDate: nextDate.toISOString().split('T')[0],
            }).returning();

            return {
              success: true,
              recurringTransaction: {
                id: recurring.id,
                amount: recurring.amount,
                type: recurring.type,
                category: categoryName,
                description: recurring.description,
                frequency: recurring.frequency,
                nextDate: recurring.nextDate,
              },
            };
          },
        }),

        getFinancialSummary: tool({
          description: "Get a summary of income, expenses, and balance for a date range",
          inputSchema: z.object({
            startDate: z.string().optional().describe("Start date in YYYY-MM-DD format (defaults to start of current month)"),
            endDate: z.string().optional().describe("End date in YYYY-MM-DD format (defaults to today)"),
          }),
          execute: async ({ startDate, endDate }: { startDate?: string; endDate?: string }) => {
            const today = new Date();
            const defaultStart = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
            const defaultEnd = today.toISOString().split('T')[0];

            const start = startDate || defaultStart;
            const end = endDate || defaultEnd;

            // Get transactions in date range
            const userTransactions = await db.query.transactions.findMany({
              where: and(
                eq(transactions.userId, userId),
                gte(transactions.date, start),
                lte(transactions.date, end)
              ),
              with: {
                categoryId: true,
              },
            });

            let totalIncome = 0;
            let totalExpenses = 0;
            const categoryBreakdown: Record<string, number> = {};

            for (const transaction of userTransactions) {
              const amount = parseFloat(transaction.amount);
              if (transaction.type === "income") {
                totalIncome += amount;
              } else {
                totalExpenses += amount;
              }
            }

            return {
              success: true,
              summary: {
                startDate: start,
                endDate: end,
                totalIncome,
                totalExpenses,
                balance: totalIncome - totalExpenses,
                transactionCount: userTransactions.length,
              },
            };
          },
        }),

        getRecentTransactions: tool({
          description: "Get the most recent transactions",
          inputSchema: z.object({
            limit: z.number().optional().default(10).describe("Number of transactions to return (max 50)"),
          }),
          execute: async ({ limit }: { limit: number }) => {
            const recentTransactions = await db.query.transactions.findMany({
              where: eq(transactions.userId, userId),
              orderBy: [desc(transactions.date), desc(transactions.createdAt)],
              limit: Math.min(limit, 50),
              with: {
                categoryId: true,
              },
            });

            return {
              success: true,
              transactions: recentTransactions.map(t => ({
                id: t.id,
                amount: t.amount,
                type: t.type,
                date: t.date,
                description: t.description,
              })),
            };
          },
        }),
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
