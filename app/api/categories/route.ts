import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { categories } from "@/db/schema/financial";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const createCategorySchema = z.object({
  name: z.string().min(1),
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

    const result = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, session.user.id));

    return NextResponse.json({ success: true, categories: result });
  } catch (error: any) {
    console.error("Get categories error:", error);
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
    const validated = createCategorySchema.parse(body);

    const category = await db
      .insert(categories)
      .values({
        id: randomUUID(),
        userId: session.user.id,
        name: validated.name,
        type: validated.type,
      })
      .returning();

    return NextResponse.json({
      success: true,
      category: category[0],
    });
  } catch (error: any) {
    console.error("Create category error:", error);
    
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

