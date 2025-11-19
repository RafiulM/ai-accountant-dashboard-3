import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { processChatMessage } from "@/lib/services/chat-service";
import { z } from "zod";

const chatMessageSchema = z.object({
  message: z.string().min(1),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional()
    .default([]),
});

export async function POST(request: NextRequest) {
  try {
    // Get session
    const session = await auth.api.getSession({ headers: request.headers });
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { message, conversationHistory } = chatMessageSchema.parse(body);

    const result = await processChatMessage(
      message,
      session.user.id,
      conversationHistory
    );

    return NextResponse.json({
      success: true,
      response: result.response,
      functionCalls: result.functionCalls,
    });
  } catch (error: any) {
    console.error("Chat API error:", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
