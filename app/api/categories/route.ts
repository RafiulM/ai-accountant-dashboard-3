import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { TransactionService } from "@/lib/services/transaction-service";
import { CreateCategoryInputSchema } from "@/lib/types/financial";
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

        // Get categories
        const categories = await TransactionService.getUserCategories(userId);

        return NextResponse.json({ categories });
    } catch (error) {
        console.error("Categories API error:", error);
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
        const validatedData = CreateCategoryInputSchema.parse(body);

        // Create category
        const category = await TransactionService.createCategory(userId, validatedData);

        return NextResponse.json({ category }, { status: 201 });
    } catch (error) {
        console.error("Create category API error:", error);
        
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



