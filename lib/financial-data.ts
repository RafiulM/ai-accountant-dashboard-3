import { db } from "@/db";
import { financialSchema } from "@/db";
import { eq, and, gte, lte, desc, sum, count, avg } from "drizzle-orm";
import { startOfDay, endOfDay, subDays, startOfMonth, endOfMonth } from "date-fns";

// Types for dashboard data
export interface FinancialSummary {
  totalExpenses: number;
  totalIncome: number;
  netIncome: number;
  totalAssets: number;
  expenseCount: number;
  incomeCount: number;
  averageExpense: number;
  averageIncome: number;
}

export interface CategorySpending {
  categoryId: string;
  categoryName: string;
  amount: number;
  transactionCount: number;
  color: string;
  icon: string;
}

export interface DailySpending {
  date: string;
  expenses: number;
  income: number;
  net: number;
}

export interface RecentTransaction {
  id: string;
  amount: number;
  type: 'expense' | 'income';
  description: string | null;
  date: Date;
  category: {
    id: string;
    name: string;
    color: string;
    icon: string;
  } | null;
}

export interface AssetSummary {
  totalValue: number;
  assetCount: number;
  assetsByType: {
    type: string;
    value: number;
    count: number;
  }[];
}

export interface InsightData {
  id: string;
  type: string;
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  isRead: boolean;
  createdAt: Date;
}

export interface DashboardData {
  summary: FinancialSummary;
  categorySpending: CategorySpending[];
  dailySpending: DailySpending[];
  recentTransactions: RecentTransaction[];
  assetSummary: AssetSummary;
  insights: InsightData[];
}

// Get financial summary for a user
export async function getFinancialSummary(userId: string, days: number = 30): Promise<FinancialSummary> {
  const startDate = startOfDay(subDays(new Date(), days));
  const endDate = endOfDay(new Date());

  // Get transactions within the date range
  const transactions = await db
    .select({
      amount: financialSchema.transactions.amount,
      type: financialSchema.transactions.type,
    })
    .from(financialSchema.transactions)
    .where(
      and(
        eq(financialSchema.transactions.userId, userId),
        gte(financialSchema.transactions.date, startDate),
        lte(financialSchema.transactions.date, endDate)
      )
    );

  // Calculate totals
  const expenses = transactions.filter(t => t.type === 'expense');
  const income = transactions.filter(t => t.type === 'income');

  const totalExpenses = expenses.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const totalIncome = income.reduce((sum, t) => sum + parseFloat(t.amount), 0);

  // Get total assets value
  const assetsResult = await db
    .select({
      totalValue: sum(financialSchema.assets.currentValue).mapWith(Number),
      count: count(financialSchema.assets.id).mapWith(Number),
    })
    .from(financialSchema.assets)
    .where(eq(financialSchema.assets.userId, userId))
    .limit(1);

  const totalAssets = assetsResult[0]?.totalValue || 0;

  return {
    totalExpenses,
    totalIncome,
    netIncome: totalIncome - totalExpenses,
    totalAssets,
    expenseCount: expenses.length,
    incomeCount: income.length,
    averageExpense: expenses.length > 0 ? totalExpenses / expenses.length : 0,
    averageIncome: income.length > 0 ? totalIncome / income.length : 0,
  };
}

// Get spending by category
export async function getCategorySpending(userId: string, days: number = 30): Promise<CategorySpending[]> {
  const startDate = startOfDay(subDays(new Date(), days));
  const endDate = endOfDay(new Date());

  const result = await db
    .select({
      categoryId: financialSchema.categories.id,
      categoryName: financialSchema.categories.name,
      color: financialSchema.categories.color,
      icon: financialSchema.categories.icon,
      amount: sum(financialSchema.transactions.amount).mapWith(Number),
      transactionCount: count(financialSchema.transactions.id).mapWith(Number),
    })
    .from(financialSchema.transactions)
    .leftJoin(
      financialSchema.categories,
      eq(financialSchema.transactions.categoryId, financialSchema.categories.id)
    )
    .where(
      and(
        eq(financialSchema.transactions.userId, userId),
        eq(financialSchema.transactions.type, 'expense'),
        gte(financialSchema.transactions.date, startDate),
        lte(financialSchema.transactions.date, endDate)
      )
    )
    .groupBy(financialSchema.categories.id, financialSchema.categories.name, financialSchema.categories.color, financialSchema.categories.icon)
    .orderBy(desc(sum(financialSchema.transactions.amount)));

  return result.map(row => ({
    categoryId: row.categoryId || 'uncategorized',
    categoryName: row.categoryName || 'Uncategorized',
    amount: row.amount || 0,
    transactionCount: row.transactionCount || 0,
    color: row.color || '#6b7280',
    icon: row.icon || 'circle',
  }));
}

// Get daily spending/income for the last 30 days
export async function getDailySpending(userId: string, days: number = 30): Promise<DailySpending[]> {
  const startDate = startOfDay(subDays(new Date(), days - 1));
  const endDate = endOfDay(new Date());

  const transactions = await db
    .select({
      date: financialSchema.transactions.date,
      amount: financialSchema.transactions.amount,
      type: financialSchema.transactions.type,
    })
    .from(financialSchema.transactions)
    .where(
      and(
        eq(financialSchema.transactions.userId, userId),
        gte(financialSchema.transactions.date, startDate),
        lte(financialSchema.transactions.date, endDate)
      )
    )
    .orderBy(financialSchema.transactions.date);

  // Group by date
  const dailyData = new Map<string, DailySpending>();

  transactions.forEach(transaction => {
    const dateStr = transaction.date.toISOString().split('T')[0];
    
    if (!dailyData.has(dateStr)) {
      dailyData.set(dateStr, {
        date: dateStr,
        expenses: 0,
        income: 0,
        net: 0,
      });
    }

    const day = dailyData.get(dateStr)!;
    const amount = parseFloat(transaction.amount);

    if (transaction.type === 'expense') {
      day.expenses += amount;
      day.net -= amount;
    } else {
      day.income += amount;
      day.net += amount;
    }
  });

  // Fill in missing days with zero values
  const result: DailySpending[] = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    result.push(dailyData.get(dateStr) || {
      date: dateStr,
      expenses: 0,
      income: 0,
      net: 0,
    });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return result;
}

// Get recent transactions
export async function getRecentTransactions(userId: string, limit: number = 10): Promise<RecentTransaction[]> {
  const transactions = await db
    .select({
      id: financialSchema.transactions.id,
      amount: financialSchema.transactions.amount,
      type: financialSchema.transactions.type,
      description: financialSchema.transactions.description,
      date: financialSchema.transactions.date,
      categoryId: financialSchema.categories.id,
      categoryName: financialSchema.categories.name,
      categoryColor: financialSchema.categories.color,
      categoryIcon: financialSchema.categories.icon,
    })
    .from(financialSchema.transactions)
    .leftJoin(
      financialSchema.categories,
      eq(financialSchema.transactions.categoryId, financialSchema.categories.id)
    )
    .where(eq(financialSchema.transactions.userId, userId))
    .orderBy(desc(financialSchema.transactions.date))
    .limit(limit);

  return transactions.map(transaction => ({
    id: transaction.id,
    amount: parseFloat(transaction.amount),
    type: transaction.type as 'expense' | 'income',
    description: transaction.description,
    date: transaction.date,
    category: transaction.categoryId ? {
      id: transaction.categoryId,
      name: transaction.categoryName || '',
      color: transaction.categoryColor || '#6b7280',
      icon: transaction.categoryIcon || 'circle',
    } : null,
  }));
}

// Get asset summary
export async function getAssetSummary(userId: string): Promise<AssetSummary> {
  const assets = await db
    .select({
      type: financialSchema.assets.type,
      currentValue: financialSchema.assets.currentValue,
    })
    .from(financialSchema.assets)
    .where(eq(financialSchema.assets.userId, userId));

  const totalValue = assets.reduce((sum, asset) => sum + parseFloat(asset.currentValue), 0);

  // Group by type
  const assetsByType = new Map<string, { value: number; count: number }>();

  assets.forEach(asset => {
    if (!assetsByType.has(asset.type)) {
      assetsByType.set(asset.type, { value: 0, count: 0 });
    }
    const typeData = assetsByType.get(asset.type)!;
    typeData.value += parseFloat(asset.currentValue);
    typeData.count += 1;
  });

  return {
    totalValue,
    assetCount: assets.length,
    assetsByType: Array.from(assetsByType.entries()).map(([type, data]) => ({
      type,
      value: data.value,
      count: data.count,
    })),
  };
}

// Get recent insights
export async function getRecentInsights(userId: string, limit: number = 5): Promise<InsightData[]> {
  const insights = await db
    .select({
      id: financialSchema.insights.id,
      type: financialSchema.insights.type,
      title: financialSchema.insights.title,
      content: financialSchema.insights.content,
      priority: financialSchema.insights.priority,
      isRead: financialSchema.insights.isRead,
      createdAt: financialSchema.insights.createdAt,
    })
    .from(financialSchema.insights)
    .where(eq(financialSchema.insights.userId, userId))
    .orderBy(desc(financialSchema.insights.createdAt))
    .limit(limit);

  return insights.map(insight => ({
    id: insight.id,
    type: insight.type,
    title: insight.title,
    content: insight.content,
    priority: insight.priority as 'low' | 'medium' | 'high',
    isRead: insight.isRead === 'true',
    createdAt: insight.createdAt,
  }));
}

// Get all dashboard data
export async function getDashboardData(userId: string): Promise<DashboardData> {
  const [summary, categorySpending, dailySpending, recentTransactions, assetSummary, insights] = await Promise.all([
    getFinancialSummary(userId),
    getCategorySpending(userId),
    getDailySpending(userId),
    getRecentTransactions(userId),
    getAssetSummary(userId),
    getRecentInsights(userId),
  ]);

  return {
    summary,
    categorySpending,
    dailySpending,
    recentTransactions,
    assetSummary,
    insights,
  };
}

// Mark insights as read
export async function markInsightAsRead(insightId: string, userId: string): Promise<void> {
  await db
    .update(financialSchema.insights)
    .set({ isRead: 'true', updatedAt: new Date() })
    .where(
      and(
        eq(financialSchema.insights.id, insightId),
        eq(financialSchema.insights.userId, userId)
      )
    );
}

// Get spending trends (comparison with previous period)
export async function getSpendingTrends(userId: string): Promise<{
  currentPeriod: number;
  previousPeriod: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'neutral';
}> {
  const currentPeriodStart = startOfMonth(new Date());
  const currentPeriodEnd = endOfMonth(new Date());
  const previousPeriodStart = startOfMonth(subDays(currentPeriodStart, 30));
  const previousPeriodEnd = endOfMonth(subDays(currentPeriodStart, 1));

  const [currentTransactions, previousTransactions] = await Promise.all([
    db
      .select({ amount: financialSchema.transactions.amount })
      .from(financialSchema.transactions)
      .where(
        and(
          eq(financialSchema.transactions.userId, userId),
          eq(financialSchema.transactions.type, 'expense'),
          gte(financialSchema.transactions.date, currentPeriodStart),
          lte(financialSchema.transactions.date, currentPeriodEnd)
        )
      ),
    db
      .select({ amount: financialSchema.transactions.amount })
      .from(financialSchema.transactions)
      .where(
        and(
          eq(financialSchema.transactions.userId, userId),
          eq(financialSchema.transactions.type, 'expense'),
          gte(financialSchema.transactions.date, previousPeriodStart),
          lte(financialSchema.transactions.date, previousPeriodEnd)
        )
      ),
  ]);

  const currentPeriod = currentTransactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const previousPeriod = previousTransactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const percentageChange = previousPeriod === 0 
    ? (currentPeriod > 0 ? 100 : 0)
    : ((currentPeriod - previousPeriod) / previousPeriod) * 100;

  let trend: 'up' | 'down' | 'neutral' = 'neutral';
  if (percentageChange > 5) trend = 'up';
  else if (percentageChange < -5) trend = 'down';

  return {
    currentPeriod,
    previousPeriod,
    percentageChange,
    trend,
  };
}