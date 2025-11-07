"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

export const description = "An interactive area chart for financial transactions"

interface Transaction {
    id: string;
    date: string;
    amount: string;
    type: "expense" | "income";
}

interface ChartAreaInteractiveProps {
    transactions?: Transaction[];
}

function transformTransactionsToChartData(transactions: Transaction[]) {
    // Group transactions by date and sum amounts by type
    const grouped = transactions.reduce((acc, t) => {
        const date = t.date;
        if (!acc[date]) {
            acc[date] = { date, expense: 0, income: 0 };
        }
        const amount = parseFloat(t.amount);
        if (t.type === "expense") {
            acc[date].expense += amount;
        } else {
            acc[date].income += amount;
        }
        return acc;
    }, {} as Record<string, { date: string; expense: number; income: number }>);

    // Convert to array and sort by date
    return Object.values(grouped)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((item) => ({
            date: item.date,
            expense: Math.abs(item.expense), // Show as positive for chart
            income: item.income,
        }));
}

const chartConfig = {
    expense: {
        label: "Expenses",
        color: "hsl(0, 84%, 60%)", // Red 500
    },
    income: {
        label: "Income",
        color: "hsl(142, 76%, 36%)", // Green 600
    },
} satisfies ChartConfig

export function ChartAreaInteractive({ transactions = [] }: ChartAreaInteractiveProps) {
    const isMobile = useIsMobile()
    const [timeRange, setTimeRange] = React.useState("90d")

    React.useEffect(() => {
        if (isMobile) {
            setTimeRange("7d")
        }
    }, [isMobile])

    // Transform transactions to chart data
    const chartData = React.useMemo(() => {
        return transformTransactionsToChartData(transactions);
    }, [transactions]);

    // Filter data by time range
    const filteredData = React.useMemo(() => {
        if (chartData.length === 0) {
            // Return empty data structure for empty state
            return [];
        }

        const referenceDate = new Date();
        let daysToSubtract = 90;
        if (timeRange === "30d") {
            daysToSubtract = 30;
        } else if (timeRange === "7d") {
            daysToSubtract = 7;
        }
        const startDate = new Date(referenceDate);
        startDate.setDate(startDate.getDate() - daysToSubtract);

        return chartData.filter((item) => {
            const date = new Date(item.date);
            return date >= startDate;
        });
    }, [chartData, timeRange]);

    // If no data, show empty state
    if (chartData.length === 0) {
        return (
            <Card className="@container/card">
                <CardHeader>
                    <CardTitle>Financial Trends</CardTitle>
                    <CardDescription>
                        No transaction data available yet. Start tracking your finances in the chat!
                    </CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card className="@container/card">
            <CardHeader>
                <CardTitle>Financial Trends</CardTitle>
                <CardDescription>
                    <span className="hidden @[540px]/card:block">
                        Income and expenses over time
                    </span>
                    <span className="@[540px]/card:hidden">Income vs Expenses</span>
                </CardDescription>
                <CardAction>
                    <ToggleGroup
                        type="single"
                        value={timeRange}
                        onValueChange={setTimeRange}
                        variant="outline"
                        className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
                    >
                        <ToggleGroupItem value="90d">Last 3 months</ToggleGroupItem>
                        <ToggleGroupItem value="30d">Last 30 days</ToggleGroupItem>
                        <ToggleGroupItem value="7d">Last 7 days</ToggleGroupItem>
                    </ToggleGroup>
                    <Select value={timeRange} onValueChange={setTimeRange}>
                        <SelectTrigger
                            className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
                            size="sm"
                            aria-label="Select a value"
                        >
                            <SelectValue placeholder="Last 3 months" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="90d" className="rounded-lg">
                                Last 3 months
                            </SelectItem>
                            <SelectItem value="30d" className="rounded-lg">
                                Last 30 days
                            </SelectItem>
                            <SelectItem value="7d" className="rounded-lg">
                                Last 7 days
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </CardAction>
            </CardHeader>
            <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
                <ChartContainer
                    config={chartConfig}
                    className="aspect-auto h-[250px] w-full"
                >
                    <AreaChart data={filteredData}>
                        <defs>
                            <linearGradient id="fillIncome" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                    offset="5%"
                                    stopColor="var(--color-income)"
                                    stopOpacity={1.0}
                                />
                                <stop
                                    offset="95%"
                                    stopColor="var(--color-income)"
                                    stopOpacity={0.1}
                                />
                            </linearGradient>
                            <linearGradient id="fillExpense" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                    offset="5%"
                                    stopColor="var(--color-expense)"
                                    stopOpacity={0.8}
                                />
                                <stop
                                    offset="95%"
                                    stopColor="var(--color-expense)"
                                    stopOpacity={0.1}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="date"
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                            minTickGap={32}
                            tickFormatter={(value) => {
                                const date = new Date(value)
                                return date.toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                })
                            }}
                        />
                        <ChartTooltip
                            cursor={false}
                            content={
                                <ChartTooltipContent
                                    labelFormatter={(value) => {
                                        return new Date(value).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                        })
                                    }}
                                    indicator="dot"
                                    formatter={(value) => {
                                        return new Intl.NumberFormat("en-US", {
                                            style: "currency",
                                            currency: "USD",
                                        }).format(value as number);
                                    }}
                                />
                            }
                        />
                        <Area
                            dataKey="expense"
                            type="natural"
                            fill="url(#fillExpense)"
                            stroke="var(--color-expense)"
                            stackId="a"
                        />
                        <Area
                            dataKey="income"
                            type="natural"
                            fill="url(#fillIncome)"
                            stroke="var(--color-income)"
                            stackId="a"
                        />
                    </AreaChart>
                </ChartContainer>
            </CardContent>
        </Card>
    )
}
