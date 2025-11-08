import { FinancialSummaryCards } from "@/components/financial-summary-cards";
import { FinancialChart } from "@/components/financial-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, Calendar } from "lucide-react";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from '@/db';
import { transactions, categories, assets } from '@/db/schema/financial';
import { eq, and, gte, sql } from 'drizzle-orm';

interface DashboardData {
  summary: {
    totalExpenses: number;
    totalIncome: number;
    netIncome: number;
    transactionCount: number;
    totalAssetsValue: number;
    assetCount: number;
    netWorth: number;
  };
  categoryBreakdown: Array<{
    categoryId: string;
    categoryName: string;
    categoryType: string;
    totalAmount: number;
    transactionCount: number;
  }>;
  dailyData: Array<{
    date: string;
    expenses: number;
    income: number;
  }>;
  period: string;
  dateRange: {
    start: string;
    end: string;
  };
}

async function getDashboardData(userId: string, period: string = 'month'): Promise<DashboardData> {
  // Calculate date range based on period
  const now = new Date();
  const startDate = new Date();
  
  switch (period) {
    case 'week':
      startDate.setDate(now.getDate() - 7);
      break;
    case 'month':
      startDate.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      startDate.setFullYear(now.getFullYear() - 1);
      break;
  }

  // Get transactions summary
  const [transactionsSummary] = await db
    .select({
      totalExpenses: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
      totalIncome: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
      transactionCount: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .where(and(
      eq(transactions.userId, userId),
      gte(transactions.date, startDate)
    ));

  // Get category breakdown
  const categoryBreakdown = await db
    .select({
      categoryId: categories.id,
      categoryName: categories.name,
      categoryType: categories.type,
      totalAmount: sql<string>`SUM(CAST(${transactions.amount} AS NUMERIC))`,
      transactionCount: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(
      eq(transactions.userId, userId),
      gte(transactions.date, startDate)
    ))
    .groupBy(categories.id, categories.name, categories.type)
    .orderBy(sql`SUM(CAST(${transactions.amount} AS NUMERIC)) DESC`);

  // Get assets total value
  const [assetsSummary] = await db
    .select({
      totalAssetsValue: sql<string>`COALESCE(SUM(CAST(${assets.value} AS NUMERIC)), 0)`,
      assetCount: sql<number>`COUNT(*)`,
    })
    .from(assets)
    .where(eq(assets.userId, userId));

  // Get daily transaction data for charts
  const dailyData = await db
    .select({
      date: sql<string>`DATE(${transactions.date})`,
      expenses: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
      income: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
    })
    .from(transactions)
    .where(and(
      eq(transactions.userId, userId),
      gte(transactions.date, startDate)
    ))
    .groupBy(sql`DATE(${transactions.date})`)
    .orderBy(sql`DATE(${transactions.date})`);

  // Calculate net worth
  const totalExpenses = parseFloat(transactionsSummary.totalExpenses);
  const totalIncome = parseFloat(transactionsSummary.totalIncome);
  const totalAssetsValue = parseFloat(assetsSummary.totalAssetsValue);
  const netWorth = (totalIncome - totalExpenses) + totalAssetsValue;

  return {
    summary: {
      totalExpenses: parseFloat(transactionsSummary.totalExpenses),
      totalIncome: parseFloat(transactionsSummary.totalIncome),
      netIncome: parseFloat(transactionsSummary.totalIncome) - parseFloat(transactionsSummary.totalExpenses),
      transactionCount: transactionsSummary.transactionCount,
      totalAssetsValue: parseFloat(assetsSummary.totalAssetsValue),
      assetCount: assetsSummary.assetCount,
      netWorth: parseFloat(netWorth.toString()),
    },
    categoryBreakdown: categoryBreakdown.map(cat => ({
      categoryId: cat.categoryId || 'uncategorized',
      categoryName: cat.categoryName || 'Uncategorized',
      categoryType: cat.categoryType || 'expense',
      totalAmount: parseFloat(cat.totalAmount),
      transactionCount: cat.transactionCount,
    })),
    dailyData: dailyData.map(day => ({
      ...day,
      expenses: parseFloat(day.expenses),
      income: parseFloat(day.income),
    })),
    period,
    dateRange: {
      start: startDate.toISOString().split('T')[0],
      end: now.toISOString().split('T')[0],
    },
  };
}

export default async function Page() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  
  if (!session?.user) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Dashboard
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p>Please sign in to view your financial dashboard.</p>
            <Button asChild>
              <a href="/sign-in">Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  try {
    const dashboardData = await getDashboardData(session.user.id, 'month');

    return (
      <div className="flex flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Financial Dashboard</h1>
            <p className="text-muted-foreground">
              Track your expenses, income, and assets
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {dashboardData.dateRange.start} - {dashboardData.dateRange.end}
          </div>
        </div>

        <FinancialSummaryCards 
          summary={dashboardData.summary} 
          period={dashboardData.period} 
        />

        <FinancialChart 
          dailyData={dashboardData.dailyData}
          categoryBreakdown={dashboardData.categoryBreakdown}
        />
      </div>
    );
  } catch (error) {
    console.error('Dashboard error:', error);
    return (
      <div className="flex flex-1 items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Dashboard Error</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <p>Unable to load dashboard data. Please try again later.</p>
          </CardContent>
        </Card>
      </div>
    );
  }
}