import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions, categories } from "@/db/schema/financial";
import { eq, and, desc } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const createTransactionSchema = z.object({
  amount: z.number().positive(),
  date: z.string(),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  type: z.enum(["expense", "income"]),
});

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    let query = db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        date: transactions.date,
        description: transactions.description,
        type: transactions.type,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(eq(transactions.userId, session.user.id))
      .orderBy(desc(transactions.date));

    if (categoryId) {
      query = query.where(and(eq(transactions.userId, session.user.id), eq(transactions.categoryId, categoryId)));
    }

    const result = await query;

    // Filter by date range if provided
    let filtered = result;
    if (startDate || endDate) {
      filtered = result.filter((t) => {
        const date = new Date(t.date);
        if (startDate && date < new Date(startDate)) return false;
        if (endDate && date > new Date(endDate)) return false;
        return true;
      });
    }

    return NextResponse.json({ success: true, transactions: filtered });
  } catch (error: any) {
    console.error("Get transactions error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validated = createTransactionSchema.parse(body);

    const transaction = await db
      .insert(transactions)
      .values({
        id: randomUUID(),
        userId: session.user.id,
        amount: validated.amount.toString(),
        date: validated.date,
        categoryId: validated.categoryId || null,
        description: validated.description || null,
        type: validated.type,
      })
      .returning();

    return NextResponse.json({
      success: true,
      transaction: transaction[0],
    });
  } catch (error: any) {
    console.error("Create transaction error:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
