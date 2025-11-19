import { IconTrendingDown, IconTrendingUp, IconCurrencyDollar, IconTrendingUp2, IconWallet } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface FinancialSummary {
  totalIncome: number;
  totalExpenses: number;
  totalAssets: number;
  netBalance: number;
  transactionCount: number;
  assetCount: number;
}

interface SectionCardsProps {
  data: FinancialSummary;
}

export function SectionCards({ data }: SectionCardsProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const savingsRate = data.totalIncome > 0 ? ((data.totalIncome - data.totalExpenses) / data.totalIncome) * 100 : 0;
  const isPositiveSavings = savingsRate >= 0;

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Income</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(data.totalIncome)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-green-600 border-green-600">
              <IconCurrencyDollar className="w-4 h-4" />
              Income
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Total earnings <IconTrendingUp2 className="size-4" />
          </div>
          <div className="text-muted-foreground">
            From {data.transactionCount} transactions
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Expenses</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(data.totalExpenses)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-red-600 border-red-600">
              <IconTrendingDown className="w-4 h-4" />
              Expenses
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Total spending <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Across all categories
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Assets</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatCurrency(data.totalAssets)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="text-blue-600 border-blue-600">
              <IconWallet className="w-4 h-4" />
              Assets
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {data.assetCount} assets tracked <IconWallet className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Current valuation
          </div>
        </CardFooter>
      </Card>
      
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Net Balance</CardDescription>
          <CardTitle className={`text-2xl font-semibold tabular-nums @[250px]/card:text-3xl ${
            data.netBalance >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {formatCurrency(data.netBalance)}
          </CardTitle>
          <CardAction>
            <Badge variant={isPositiveSavings ? "outline" : "destructive"} className={
              isPositiveSavings ? "text-green-600 border-green-600" : ""
            }>
              {isPositiveSavings ? <IconTrendingUp /> : <IconTrendingDown />}
              {savingsRate.toFixed(1)}%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {isPositiveSavings ? 'Positive savings rate' : 'Negative cash flow'} 
            {isPositiveSavings ? <IconTrendingUp className="size-4" /> : <IconTrendingDown className="size-4" />}
          </div>
          <div className="text-muted-foreground">
            Income minus expenses
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
