"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions, transactionCategories, assets } from "@/db/schema/financial";
import { eq, and, desc, gte, lte, sum, count } from "drizzle-orm";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { headers } from "next/headers";

export async function getFinancialSummary() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const userId = session.user.id;

  // Get all user transactions
  const userTransactions = await db.select()
    .from(transactions)
    .where(eq(transactions.userId, userId));

  // Get all user assets
  const userAssets = await db.select()
    .from(assets)
    .where(eq(assets.userId, userId));

  // Calculate totals
  const totalIncome = userTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalExpenses = userTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalAssets = userAssets
    .reduce((sum, a) => sum + parseFloat(a.currentValue), 0);

  const netBalance = totalIncome - totalExpenses + totalAssets;

  // Get monthly data for the last 6 months
  const monthlyData = [];
  for (let i = 5; i >= 0; i--) {
    const date = subMonths(new Date(), i);
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);

    const monthTransactions = userTransactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= monthStart && transactionDate <= monthEnd;
    });

    const monthIncome = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const monthExpenses = monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    monthlyData.push({
      month: format(date, 'MMM yyyy'),
      income: monthIncome,
      expenses: monthExpenses,
      net: monthIncome - monthExpenses,
    });
  }

  // Get recent transactions (last 10)
  const recentTransactions = await db.select({
    id: transactions.id,
    amount: transactions.amount,
    description: transactions.description,
    type: transactions.type,
    date: transactions.date,
    categoryName: transactionCategories.name,
  })
    .from(transactions)
    .leftJoin(transactionCategories, eq(transactions.categoryId, transactionCategories.id))
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.date))
    .limit(10);

  // Get category breakdown
  const categoryBreakdown = await db.select({
    categoryName: transactionCategories.name,
    type: transactionCategories.type,
    totalAmount: sum(transactions.amount).mapWith(Number),
    count: count(transactions.id),
  })
    .from(transactions)
    .leftJoin(transactionCategories, eq(transactions.categoryId, transactionCategories.id))
    .where(eq(transactions.userId, userId))
    .groupBy(transactionCategories.name, transactionCategories.type)
    .orderBy(desc(sum(transactions.amount)));

  return {
    summary: {
      totalIncome,
      totalExpenses,
      totalAssets,
      netBalance,
      transactionCount: userTransactions.length,
      assetCount: userAssets.length,
    },
    monthlyData,
    recentTransactions: recentTransactions.map(t => ({
      ...t,
      amount: parseFloat(t.amount),
    })),
    categoryBreakdown,
  };
}

export async function getTransactions(limit: number = 50, startDate?: Date, endDate?: Date) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const userId = session.user.id;

  let query = db.select()
    .from(transactions)
    .leftJoin(transactionCategories, eq(transactions.categoryId, transactionCategories.id))
    .where(eq(transactions.userId, userId));

  if (startDate) {
    query = db.select()
      .from(transactions)
      .leftJoin(transactionCategories, eq(transactions.categoryId, transactionCategories.id))
      .where(and(
        eq(transactions.userId, userId),
        gte(transactions.date, startDate)
      ));
  }

  if (endDate) {
    query = db.select()
      .from(transactions)
      .leftJoin(transactionCategories, eq(transactions.categoryId, transactionCategories.id))
      .where(and(
        eq(transactions.userId, userId),
        lte(transactions.date, endDate)
      ));
  }

  const userTransactions = await query
    .orderBy(desc(transactions.date))
    .limit(limit);

  return userTransactions.map(t => ({
    id: t.transactions.id,
    amount: parseFloat(t.transactions.amount),
    description: t.transactions.description,
    type: t.transactions.type as 'income' | 'expense',
    date: t.transactions.date,
    categoryName: t.transaction_categories?.name || undefined,
  }));
}

export async function getAssets() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const userAssets = await db.select()
    .from(assets)
    .where(eq(assets.userId, session.user.id))
    .orderBy(desc(assets.createdAt));

  return userAssets.map(asset => ({
    ...asset,
    currentValue: parseFloat(asset.currentValue),
    purchaseValue: asset.purchaseValue ? parseFloat(asset.purchaseValue) : null,
  }));
}

export async function addTransaction(data: {
  amount: number;
  description: string;
  type: 'income' | 'expense';
  categoryName?: string;
  date?: Date;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  // Create or get category
  let category;
  if (data.categoryName) {
    category = await db.select()
      .from(transactionCategories)
      .where(and(
        eq(transactionCategories.userId, session.user.id),
        eq(transactionCategories.name, data.categoryName),
        eq(transactionCategories.type, data.type)
      ))
      .limit(1);

    if (category.length === 0) {
      const newCategory = {
        id: `cat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: data.categoryName,
        type: data.type,
        userId: session.user.id,
      };
      await db.insert(transactionCategories).values(newCategory);
      category = [newCategory];
    }
  }

  const transaction = {
    id: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    amount: data.amount.toString(),
    description: data.description,
    type: data.type,
    categoryId: category?.[0]?.id || null,
    userId: session.user.id,
    date: data.date || new Date(),
  };

  await db.insert(transactions).values(transaction);

  return {
    ...transaction,
    amount: parseFloat(transaction.amount),
  };
}

export async function addAsset(data: {
  name: string;
  type: 'real_estate' | 'vehicle' | 'investment' | 'other';
  currentValue: number;
  purchaseValue?: number;
  purchaseDate?: Date;
  description?: string;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    throw new Error("Unauthorized");
  }

  const asset = {
    id: `asset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name: data.name,
    type: data.type,
    currentValue: data.currentValue.toString(),
    purchaseValue: data.purchaseValue?.toString(),
    purchaseDate: data.purchaseDate || null,
    description: data.description || null,
    userId: session.user.id,
  };

  await db.insert(assets).values(asset);

  return {
    ...asset,
    currentValue: parseFloat(asset.currentValue),
    purchaseValue: asset.purchaseValue ? parseFloat(asset.purchaseValue) : null,
  };
}
