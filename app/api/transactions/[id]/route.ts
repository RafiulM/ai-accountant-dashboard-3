import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { transactions } from "@/db/schema/financial";
import { eq, and } from "drizzle-orm";
import { z } from "zod";

const updateTransactionSchema = z.object({
  amount: z.number().positive().optional(),
  date: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  type: z.enum(["expense", "income"]).optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const validated = updateTransactionSchema.parse(body);

    // Verify transaction belongs to user
    const existing = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.user.id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    const updateData: any = {};
    if (validated.amount !== undefined) updateData.amount = validated.amount.toString();
    if (validated.date !== undefined) updateData.date = validated.date;
    if (validated.categoryId !== undefined) updateData.categoryId = validated.categoryId;
    if (validated.description !== undefined) updateData.description = validated.description;
    if (validated.type !== undefined) updateData.type = validated.type;

    const updated = await db
      .update(transactions)
      .set(updateData)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.user.id)))
      .returning();

    return NextResponse.json({
      success: true,
      transaction: updated[0],
    });
  } catch (error: any) {
    console.error("Update transaction error:", error);
    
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Verify transaction belongs to user
    const existing = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.user.id)))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    await db
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userId, session.user.id)));

    return NextResponse.json({
      success: true,
      message: "Transaction deleted",
    });
  } catch (error: any) {
    console.error("Delete transaction error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

