"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions } from "@/db/schema/transactions";
import { eq, gte, and, desc, sql } from "drizzle-orm";
import { headers } from "next/headers";

export async function getFinancialSummary(period: "week" | "month" | "year" | "all" = "all") {
  const headersList = await headers();
  // Convert ReadonlyHeaders to a format Better Auth expects
  const headersObj = new Headers();
  headersList.forEach((value, key) => {
    headersObj.set(key, value);
  });
  const session = await auth.api.getSession({ headers: headersObj });
  
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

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
        .orderBy(desc(transactions.date))
    : await db
        .select()
        .from(transactions)
        .where(eq(transactions.userId, session.user.id))
        .orderBy(desc(transactions.date));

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
    totalIncome,
    totalExpenses,
    totalAssets,
    netWorth,
    transactionCount: allTransactions.length,
  };
}

export async function getRecentTransactions(limit: number = 10) {
  const headersList = await headers();
  // Convert ReadonlyHeaders to a format Better Auth expects
  const headersObj = new Headers();
  headersList.forEach((value, key) => {
    headersObj.set(key, value);
  });
  const session = await auth.api.getSession({ headers: headersObj });
  
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const recentTransactions = await db
    .select()
    .from(transactions)
    .where(eq(transactions.userId, session.user.id))
    .orderBy(desc(transactions.date))
    .limit(limit);

  return recentTransactions.map((t) => ({
    id: t.id,
    type: t.type,
    amount: parseFloat(t.amount),
    category: t.category || "Uncategorized",
    description: t.description || "",
    date: t.date.toISOString(),
  }));
}

export async function getChartData(period: "week" | "month" | "year" = "month") {
  const headersList = await headers();
  // Convert ReadonlyHeaders to a format Better Auth expects
  const headersObj = new Headers();
  headersList.forEach((value, key) => {
    headersObj.set(key, value);
  });
  const session = await auth.api.getSession({ headers: headersObj });
  
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  const now = new Date();
  let startDate: Date;

  if (period === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else {
    startDate = new Date(now.getFullYear(), 0, 1);
  }

  const allTransactions = await db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, session.user.id),
        gte(transactions.date, startDate)
      )
    )
    .orderBy(transactions.date);

  // Group by date
  const groupedByDate: Record<string, { income: number; expense: number }> = {};

  allTransactions.forEach((t) => {
    const dateKey = t.date.toISOString().split("T")[0];
    if (!groupedByDate[dateKey]) {
      groupedByDate[dateKey] = { income: 0, expense: 0 };
    }
    const amount = parseFloat(t.amount);
    if (t.type === "income") {
      groupedByDate[dateKey].income += amount;
    } else if (t.type === "expense") {
      groupedByDate[dateKey].expense += amount;
    }
  });

  // Convert to array format for chart
  const chartData = Object.entries(groupedByDate)
    .map(([date, values]) => ({
      date,
      income: values.income,
      expense: values.expense,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return chartData;
}


