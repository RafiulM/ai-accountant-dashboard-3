import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions, assets } from "@/db/schema/financial";
import { eq, and, gte, lte } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Get all transactions for the user
    let transactionsQuery = db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, session.user.id));

    if (startDate && endDate) {
      transactionsQuery = transactionsQuery.where(
        and(
          eq(transactions.userId, session.user.id),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      );
    }

    const userTransactions = await transactionsQuery;

    // Calculate totals
    const totalIncome = userTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    const totalExpenses = userTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + parseFloat(t.amount), 0);

    // Get assets
    const userAssets = await db
      .select()
      .from(assets)
      .where(eq(assets.userId, session.user.id));

    const totalAssets = userAssets.reduce((sum, a) => sum + parseFloat(a.value), 0);

    // Calculate net worth
    const netWorth = totalAssets + totalIncome - totalExpenses;
    const netBalance = totalIncome - totalExpenses;

    // Group transactions by date for chart data
    const transactionsByDate = userTransactions.reduce((acc, t) => {
      const date = t.date;
      if (!acc[date]) {
        acc[date] = { date, income: 0, expenses: 0 };
      }
      if (t.type === "income") {
        acc[date].income += parseFloat(t.amount);
      } else {
        acc[date].expenses += parseFloat(t.amount);
      }
      return acc;
    }, {} as Record<string, { date: string; income: number; expenses: number }>);

    const chartData = Object.values(transactionsByDate)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((item) => ({
        date: item.date,
        income: item.income,
        expenses: item.expenses,
      }));

    // Category breakdown
    const categoryBreakdown = userTransactions.reduce((acc, t) => {
      const category = t.categoryId || "Uncategorized";
      if (!acc[category]) {
        acc[category] = { category, total: 0, count: 0 };
      }
      acc[category].total += parseFloat(t.amount);
      acc[category].count += 1;
      return acc;
    }, {} as Record<string, { category: string; total: number; count: number }>);

    return NextResponse.json({
      success: true,
      summary: {
        totalIncome,
        totalExpenses,
        netBalance,
        totalAssets,
        netWorth,
      },
      chartData,
      categoryBreakdown: Object.values(categoryBreakdown),
      recentTransactions: userTransactions.slice(0, 10),
    });
  } catch (error: any) {
    console.error("Dashboard data error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

