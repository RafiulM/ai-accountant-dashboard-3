import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { TransactionService } from "@/lib/services/transaction-service";
import { CreateTransactionInputSchema } from "@/lib/types/financial";
import { z } from "zod";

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

        // Get query parameters
        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get("startDate") || undefined;
        const endDate = searchParams.get("endDate") || undefined;
        const categoryId = searchParams.get("categoryId") || undefined;
        const type = searchParams.get("type") as "expense" | "income" | undefined;

        // Get transactions
        const transactions = await TransactionService.getUserTransactions(userId, {
            startDate,
            endDate,
            categoryId,
            type,
        });

        return NextResponse.json({ transactions });
    } catch (error) {
        console.error("Transactions API error:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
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

        // Parse and validate request body
        const body = await request.json();
        const validatedData = CreateTransactionInputSchema.parse(body);

        // Create transaction
        const transaction = await TransactionService.createTransaction(userId, validatedData);

        return NextResponse.json({ transaction }, { status: 201 });
    } catch (error) {
        console.error("Create transaction API error:", error);
        
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: "Invalid request data", details: error.errors },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}



