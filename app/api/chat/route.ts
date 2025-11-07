import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { processChatMessage, type ChatMessage } from "@/lib/ai/openai";
import { TransactionService } from "@/lib/services/transaction-service";
import { z } from "zod";

const ChatRequestSchema = z.object({
    message: z.string().min(1),
    conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string(),
    })).optional(),
});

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
        const validatedData = ChatRequestSchema.parse(body);

        // Prepare conversation history
        const conversationHistory: ChatMessage[] = validatedData.conversationHistory || [];
        const currentMessage: ChatMessage = {
            role: "user",
            content: validatedData.message,
        };

        // Process message with AI
        const aiResponse = await processChatMessage(
            [...conversationHistory, currentMessage],
            userId
        );

        // Execute function calls if any
        if (aiResponse.functionCalls && aiResponse.functionCalls.length > 0) {
            for (const functionCall of aiResponse.functionCalls) {
                try {
                    switch (functionCall.name) {
                        case "addExpense": {
                            const { amount, description, categoryName, date } = functionCall.arguments;
                            await TransactionService.createTransaction(userId, {
                                amount: typeof amount === "number" ? amount : parseFloat(amount as string),
                                description: description as string,
                                categoryName: categoryName as string | undefined,
                                date: (date as string) || new Date().toISOString().split("T")[0],
                                type: "expense",
                            });
                            break;
                        }
                        case "addIncome": {
                            const { amount, description, categoryName, date } = functionCall.arguments;
                            await TransactionService.createTransaction(userId, {
                                amount: typeof amount === "number" ? amount : parseFloat(amount as string),
                                description: description as string,
                                categoryName: categoryName as string | undefined,
                                date: (date as string) || new Date().toISOString().split("T")[0],
                                type: "income",
                            });
                            break;
                        }
                        case "addAsset": {
                            const { name, value, acquiredDate } = functionCall.arguments;
                            await TransactionService.createAsset(userId, {
                                name: name as string,
                                value: typeof value === "number" ? value : parseFloat(value as string),
                                acquiredDate: acquiredDate as string | undefined,
                            });
                            break;
                        }
                        case "getFinancialSummary": {
                            const { startDate, endDate } = functionCall.arguments;
                            const summary = await TransactionService.getFinancialSummary(userId, {
                                startDate: startDate as string | undefined,
                                endDate: endDate as string | undefined,
                            });
                            
                            // Append summary to response
                            const summaryText = `Here's your financial summary:
- Total Income: $${summary.totalIncome}
- Total Expenses: $${summary.totalExpenses}
- Net Balance: $${summary.netBalance}
- Asset Value: $${summary.assetValue}`;
                            
                            aiResponse.response = aiResponse.response
                                ? `${aiResponse.response}\n\n${summaryText}`
                                : summaryText;
                            break;
                        }
                        default:
                            console.warn(`Unknown function call: ${functionCall.name}`);
                    }
                } catch (error) {
                    console.error(`Error executing function ${functionCall.name}:`, error);
                    // Continue processing other function calls
                }
            }
        }

        return NextResponse.json({
            response: aiResponse.response,
            functionCalls: aiResponse.functionCalls,
        });
    } catch (error) {
        console.error("Chat API error:", error);
        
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



