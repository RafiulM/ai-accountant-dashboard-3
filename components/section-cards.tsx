import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface SectionCardsProps {
    totalIncome?: string;
    totalExpenses?: string;
    netBalance?: string;
    assetValue?: string;
}

function formatCurrency(amount: string | undefined): string {
    if (!amount) return "$0.00";
    const num = parseFloat(amount);
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
    }).format(num);
}

export function SectionCards({ 
    totalIncome = "0.00", 
    totalExpenses = "0.00", 
    netBalance = "0.00",
    assetValue = "0.00",
}: SectionCardsProps) {
    const netBalanceNum = parseFloat(netBalance);
    const isPositive = netBalanceNum >= 0;

    return (
        <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
            <Card className="@container/card">
                <CardHeader>
                    <CardDescription>Total Income</CardDescription>
                    <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                        {formatCurrency(totalIncome)}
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
                        Total income received <IconTrendingUp className="size-4" />
                    </div>
                    <div className="text-muted-foreground">
                        All income transactions
                    </div>
                </CardFooter>
            </Card>
            <Card className="@container/card">
                <CardHeader>
                    <CardDescription>Total Expenses</CardDescription>
                    <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                        {formatCurrency(totalExpenses)}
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
                        Total spending <IconTrendingDown className="size-4" />
                    </div>
                    <div className="text-muted-foreground">
                        All expense transactions
                    </div>
                </CardFooter>
            </Card>
            <Card className="@container/card">
                <CardHeader>
                    <CardDescription>Net Balance</CardDescription>
                    <CardTitle className={`text-2xl font-semibold tabular-nums @[250px]/card:text-3xl ${isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                        {formatCurrency(netBalance)}
                    </CardTitle>
                    <CardAction>
                        <Badge variant="outline" className={isPositive ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                            {isPositive ? <IconTrendingUp /> : <IconTrendingDown />}
                            {isPositive ? "Positive" : "Negative"}
                        </Badge>
                    </CardAction>
                </CardHeader>
                <CardFooter className="flex-col items-start gap-1.5 text-sm">
                    <div className="line-clamp-1 flex gap-2 font-medium">
                        {isPositive ? "You're in the green!" : "Expenses exceed income"} {isPositive ? <IconTrendingUp className="size-4" /> : <IconTrendingDown className="size-4" />}
                    </div>
                    <div className="text-muted-foreground">
                        Income minus expenses
                    </div>
                </CardFooter>
            </Card>
            <Card className="@container/card">
                <CardHeader>
                    <CardDescription>Asset Value</CardDescription>
                    <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                        {formatCurrency(assetValue)}
                    </CardTitle>
                    <CardAction>
                        <Badge variant="outline">
                            <IconTrendingUp />
                            Assets
                        </Badge>
                    </CardAction>
                </CardHeader>
                <CardFooter className="flex-col items-start gap-1.5 text-sm">
                    <div className="line-clamp-1 flex gap-2 font-medium">
                        Total asset value <IconTrendingUp className="size-4" />
                    </div>
                    <div className="text-muted-foreground">
                        Sum of all tracked assets
                    </div>
                </CardFooter>
            </Card>
        </div>
    )
}
