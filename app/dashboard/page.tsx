import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { TransactionsTable } from "@/components/transactions-table"
import { SectionCards } from "@/components/section-cards"
import { getFinancialSummary } from "@/lib/actions"

export default async function Page() {
  const data = await getFinancialSummary();

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <SectionCards data={data.summary} />
        <div className="px-4 lg:px-6">
          <ChartAreaInteractive data={data.monthlyData} />
        </div>
        <div className="px-4 lg:px-6">
          <TransactionsTable data={data.recentTransactions.map(t => ({
            ...t,
            type: t.type as 'income' | 'expense',
            categoryName: t.categoryName || undefined
          }))} />
        </div>
      </div>
    </div>
  )
}