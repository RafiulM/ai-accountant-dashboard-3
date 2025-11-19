import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { assets } from "@/db/schema/financial";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { randomUUID } from "crypto";

const createAssetSchema = z.object({
  name: z.string().min(1),
  value: z.number().positive(),
  acquiredDate: z.string().optional(),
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
      .from(assets)
      .where(eq(assets.userId, session.user.id));

    return NextResponse.json({ success: true, assets: result });
  } catch (error: any) {
    console.error("Get assets error:", error);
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
    const validated = createAssetSchema.parse(body);

    const asset = await db
      .insert(assets)
      .values({
        id: randomUUID(),
        userId: session.user.id,
        name: validated.name,
        value: validated.value.toString(),
        acquiredDate: validated.acquiredDate || undefined,
      })
      .returning();

    return NextResponse.json({
      success: true,
      asset: asset[0],
    });
  } catch (error: any) {
    console.error("Create asset error:", error);
    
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

