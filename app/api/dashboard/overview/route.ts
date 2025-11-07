import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { TransactionService } from "@/lib/services/transaction-service";

export async function GET(request: NextRequest) {
    try {
        // Authenticate user
        const session = await auth.api.getSession({ headers: request.headers });
        
        if (!session?.user) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const userId = session.user.id;

        // Get query parameters for date filtering
        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get("startDate") || undefined;
        const endDate = searchParams.get("endDate") || undefined;

        // Get financial summary
        const summary = await TransactionService.getFinancialSummary(userId, {
            startDate,
            endDate,
        });

        return NextResponse.json({
            ...summary,
            period: {
                start: startDate,
                end: endDate,
            },
        });
    } catch (error) {
        console.error("Dashboard overview API error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}



