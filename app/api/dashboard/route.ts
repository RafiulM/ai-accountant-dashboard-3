import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { transactions, categories, assets } from '@/db/schema/financial';
import { auth } from '@/lib/auth';
import { eq, and, gte, sql } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month'; // week, month, year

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
        eq(transactions.userId, session.user.id),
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
        eq(transactions.userId, session.user.id),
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
      .where(eq(assets.userId, session.user.id));

    // Get daily transaction data for charts
    const dailyData = await db
      .select({
        date: sql<string>`DATE(${transactions.date})`,
        expenses: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'expense' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
        income: sql<string>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'income' THEN CAST(${transactions.amount} AS NUMERIC) ELSE 0 END), 0)`,
      })
      .from(transactions)
      .where(and(
        eq(transactions.userId, session.user.id),
        gte(transactions.date, startDate)
      ))
      .groupBy(sql`DATE(${transactions.date})`)
      .orderBy(sql`DATE(${transactions.date})`);

    // Calculate net worth
    const totalExpenses = parseFloat(transactionsSummary.totalExpenses);
    const totalIncome = parseFloat(transactionsSummary.totalIncome);
    const totalAssetsValue = parseFloat(assetsSummary.totalAssetsValue);
    const netWorth = (totalIncome - totalExpenses) + totalAssetsValue;

    const response = {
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
        ...cat,
        totalAmount: parseFloat(cat.totalAmount),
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

    return NextResponse.json(response);

  } catch (error) {
    console.error('Dashboard API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
