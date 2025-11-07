import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { TransactionsTable } from "@/components/transactions-table"
import { SectionCards } from "@/components/section-cards"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { TransactionService } from "@/lib/services/transaction-service"

async function getDashboardData() {
    try {
        const cookieStore = await cookies()
        
        // Convert cookies to headers for Better Auth
        // Build cookie header string from all cookies
        const cookieArray: string[] = []
        cookieStore.getAll().forEach((cookie) => {
            cookieArray.push(`${cookie.name}=${cookie.value}`)
        })
        const cookieHeader = cookieArray.join('; ')
        
        const headers = new Headers()
        if (cookieHeader) {
            headers.set('cookie', cookieHeader)
        }
        
        const session = await auth.api.getSession({ headers })
        
        if (!session?.user) {
            console.log("No session found for dashboard - redirecting to sign in")
            redirect("/sign-in")
        }

        const userId = session.user.id
        console.log("Fetching dashboard data for user:", userId)

        // Get financial summary
        const overview = await TransactionService.getFinancialSummary(userId)

        // Get transactions
        const transactions = await TransactionService.getUserTransactions(userId)

        console.log("Dashboard data fetched:", { 
            overview, 
            transactionCount: transactions?.length || 0 
        })

        return {
            overview,
            transactions: transactions || [],
        }
    } catch (error) {
        console.error("Error fetching dashboard data:", error)
        return {
            overview: null,
            transactions: [],
        }
    }
}

export default async function Page() {
    const { overview, transactions } = await getDashboardData()

    return (
        <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <SectionCards 
                    totalIncome={overview?.totalIncome || "0.00"}
                    totalExpenses={overview?.totalExpenses || "0.00"}
                    netBalance={overview?.netBalance || "0.00"}
                    assetValue={overview?.assetValue || "0.00"}
                />
                <div className="px-4 lg:px-6">
                    <ChartAreaInteractive transactions={transactions} />
                </div>
                <TransactionsTable data={transactions} />
            </div>
        </div>
    )
}
