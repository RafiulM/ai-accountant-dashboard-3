"use client";

import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getFinancialSummary } from "@/lib/actions";

interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  totalAssets: number;
  netWorth: number;
  transactionCount: number;
}

export function SectionCards() {
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSummary() {
      try {
        const data = await getFinancialSummary("all");
        setSummary(data);
      } catch (error) {
        console.error("Failed to fetch financial summary:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchSummary();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="@container/card">
            <CardHeader>
              <CardDescription>Loading...</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                $0.00
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  const income = summary?.totalIncome || 0;
  const expenses = summary?.totalExpenses || 0;
  const assets = summary?.totalAssets || 0;
  const netWorth = summary?.netWorth || 0;
  const transactionCount = summary?.transactionCount || 0;

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Income</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(income)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-green-600 dark:text-green-400">
              <IconTrendingUp />
              Income
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            All-time income <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Total income from all transactions
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Expenses</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(expenses)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-red-600 dark:text-red-400">
              <IconTrendingDown />
              Expenses
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            All-time expenses <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Total expenses from all transactions
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Assets</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(assets)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-blue-600 dark:text-blue-400">
              <IconTrendingUp />
              Assets
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Total asset value <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">All tracked assets combined</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Net Worth</CardDescription>
          <CardTitle className={`text-2xl font-semibold tabular-nums @[250px]/card:text-3xl ${
            netWorth >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
          }`}>
            {formatCurrency(netWorth)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {netWorth >= 0 ? (
                <>
                  <IconTrendingUp />
                  Positive
                </>
              ) : (
                <>
                  <IconTrendingDown />
                  Negative
                </>
              )}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {netWorth >= 0 ? "Positive balance" : "Negative balance"} {netWorth >= 0 ? <IconTrendingUp className="size-4" /> : <IconTrendingDown className="size-4" />}
          </div>
          <div className="text-muted-foreground">
            {transactionCount} transaction{transactionCount !== 1 ? "s" : ""} tracked
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
