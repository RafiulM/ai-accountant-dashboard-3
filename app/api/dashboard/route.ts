import { NextResponse } from "next/server";
import { db, transactions, categories, budgets } from "@/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { eq, and, gte, lte, sql, desc } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "month"; // month, quarter, year

    // Calculate date range based on period
    const today = new Date();
    let startDate: Date;

    switch (period) {
      case "week":
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 7);
        break;
      case "month":
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case "quarter":
        const currentQuarter = Math.floor(today.getMonth() / 3);
        startDate = new Date(today.getFullYear(), currentQuarter * 3, 1);
        break;
      case "year":
        startDate = new Date(today.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    }

    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = today.toISOString().split('T')[0];

    // Get all transactions for the period
    const userTransactions = await db.query.transactions.findMany({
      where: and(
        eq(transactions.userId, userId),
        gte(transactions.date, startDateStr),
        lte(transactions.date, endDateStr)
      ),
      orderBy: [desc(transactions.date)],
      limit: 100,
    });

    // Calculate totals
    let totalIncome = 0;
    let totalExpenses = 0;
    const categoryTotals: Record<string, { name: string; total: number; type: string }> = {};
    const dailyData: Record<string, { date: string; income: number; expenses: number }> = {};

    for (const transaction of userTransactions) {
      const amount = parseFloat(transaction.amount);

      if (transaction.type === "income") {
        totalIncome += amount;
      } else {
        totalExpenses += amount;
      }

      // Track daily totals for chart
      if (!dailyData[transaction.date]) {
        dailyData[transaction.date] = { date: transaction.date, income: 0, expenses: 0 };
      }
      if (transaction.type === "income") {
        dailyData[transaction.date].income += amount;
      } else {
        dailyData[transaction.date].expenses += amount;
      }
    }

    // Get categories with totals
    const allCategories = await db.query.categories.findMany({
      where: eq(categories.userId, userId),
    });

    // Calculate category totals
    for (const transaction of userTransactions) {
      if (transaction.categoryId) {
        const category = allCategories.find(c => c.id === transaction.categoryId);
        if (category) {
          if (!categoryTotals[category.id]) {
            categoryTotals[category.id] = {
              name: category.name,
              total: 0,
              type: category.type,
            };
          }
          categoryTotals[category.id].total += parseFloat(transaction.amount);
        }
      }
    }

    // Get active budgets
    const activeBudgets = await db.query.budgets.findMany({
      where: and(
        eq(budgets.userId, userId),
        eq(budgets.isActive, "true"),
        lte(budgets.startDate, endDateStr),
      ),
    });

    // Calculate budget progress
    const budgetProgress = await Promise.all(
      activeBudgets.map(async (budget) => {
        const category = allCategories.find(c => c.id === budget.categoryId);

        // Get spent amount for this budget period
        const spent = userTransactions
          .filter(t =>
            t.categoryId === budget.categoryId &&
            t.date >= budget.startDate &&
            (!budget.endDate || t.date <= budget.endDate)
          )
          .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        const budgetAmount = parseFloat(budget.amount);
        const percentage = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;

        return {
          id: budget.id,
          category: category?.name || "Unknown",
          budgetAmount,
          spent,
          remaining: Math.max(0, budgetAmount - spent),
          percentage: Math.min(100, Math.round(percentage)),
          period: budget.period,
          startDate: budget.startDate,
          endDate: budget.endDate,
          alertThreshold: parseFloat(budget.alertThreshold || "80"),
        };
      })
    );

    // Get recent transactions with category names
    const recentTransactions = userTransactions.slice(0, 10).map(t => {
      const category = allCategories.find(c => c.id === t.categoryId);
      return {
        id: t.id,
        amount: t.amount,
        type: t.type,
        date: t.date,
        category: category?.name || "Uncategorized",
        description: t.description,
      };
    });

    // Prepare chart data (last 30 days)
    const chartData = Object.values(dailyData).sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Category breakdown for pie chart
    const expensesByCategory = Object.values(categoryTotals)
      .filter(c => c.type === "expense")
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    return NextResponse.json({
      summary: {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
        transactionCount: userTransactions.length,
        period,
        startDate: startDateStr,
        endDate: endDateStr,
      },
      chartData,
      expensesByCategory,
      budgetProgress,
      recentTransactions,
      categories: allCategories.map(c => ({
        id: c.id,
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
      })),
    });

  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "An error occurred fetching dashboard data" },
      { status: 500 }
    );
  }
}
