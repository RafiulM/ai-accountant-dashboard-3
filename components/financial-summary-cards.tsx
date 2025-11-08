"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, Wallet, PiggyBank, ArrowUpDown } from "lucide-react";

interface FinancialSummary {
  totalExpenses: number;
  totalIncome: number;
  netIncome: number;
  transactionCount: number;
  totalAssetsValue: number;
  assetCount: number;
  netWorth: number;
}

interface FinancialSummaryCardsProps {
  summary: FinancialSummary;
  period: string;
}

export function FinancialSummaryCards({ summary, period }: FinancialSummaryCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const cards = [
    {
      title: "Total Income",
      value: formatCurrency(summary.totalIncome),
      icon: TrendingUp,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-900/20",
    },
    {
      title: "Total Expenses",
      value: formatCurrency(summary.totalExpenses),
      icon: TrendingDown,
      color: "text-red-600",
      bgColor: "bg-red-50 dark:bg-red-900/20",
    },
    {
      title: "Net Income",
      value: formatCurrency(summary.netIncome),
      icon: ArrowUpDown,
      color: summary.netIncome >= 0 ? "text-green-600" : "text-red-600",
      bgColor: summary.netIncome >= 0 ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20",
    },
    {
      title: "Total Assets",
      value: formatCurrency(summary.totalAssetsValue),
      icon: PiggyBank,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-900/20",
    },
    {
      title: "Net Worth",
      value: formatCurrency(summary.netWorth),
      icon: Wallet,
      color: summary.netWorth >= 0 ? "text-green-600" : "text-red-600",
      bgColor: summary.netWorth >= 0 ? "bg-green-50 dark:bg-green-900/20" : "bg-red-50 dark:bg-red-900/20",
    },
    {
      title: "Transactions",
      value: summary.transactionCount.toString(),
      icon: DollarSign,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-900/20",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <div className={`p-2 rounded-md ${card.bgColor}`}>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">
                Last {period}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
