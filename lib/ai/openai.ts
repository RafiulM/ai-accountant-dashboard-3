import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
}

export const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export interface ChatMessage {
    role: "user" | "assistant" | "system";
    content: string;
}

// Define function schemas for OpenAI function calling
export const financialFunctions = [
    {
        name: "addExpense",
        description: "Add an expense transaction. Use this when the user mentions spending money, paying for something, or making a purchase.",
        parameters: {
            type: "object",
            properties: {
                amount: {
                    type: "number",
                    description: "The amount of money spent (positive number)",
                },
                description: {
                    type: "string",
                    description: "A brief description of what the expense was for",
                },
                categoryName: {
                    type: "string",
                    description: "The category name for this expense (e.g., 'Groceries', 'Dining', 'Transportation', 'Utilities')",
                },
                date: {
                    type: "string",
                    description: "The date of the expense in YYYY-MM-DD format. Default to today's date if not specified.",
                },
            },
            required: ["amount", "description"],
        },
    },
    {
        name: "addIncome",
        description: "Add an income transaction. Use this when the user mentions receiving money, salary, payment, or any form of income.",
        parameters: {
            type: "object",
            properties: {
                amount: {
                    type: "number",
                    description: "The amount of money received (positive number)",
                },
                description: {
                    type: "string",
                    description: "A brief description of the income source (e.g., 'Salary', 'Freelance work', 'Investment returns')",
                },
                categoryName: {
                    type: "string",
                    description: "The category name for this income (e.g., 'Salary', 'Freelance', 'Investment')",
                },
                date: {
                    type: "string",
                    description: "The date of the income in YYYY-MM-DD format. Default to today's date if not specified.",
                },
            },
            required: ["amount", "description"],
        },
    },
    {
        name: "addAsset",
        description: "Add or update an asset. Use this when the user mentions owning something of value like a car, house, stocks, or savings account.",
        parameters: {
            type: "object",
            properties: {
                name: {
                    type: "string",
                    description: "The name of the asset (e.g., 'Car', 'House', 'Savings Account', 'Stock Portfolio')",
                },
                value: {
                    type: "number",
                    description: "The current value of the asset (positive number)",
                },
                acquiredDate: {
                    type: "string",
                    description: "The date when the asset was acquired in YYYY-MM-DD format (optional)",
                },
            },
            required: ["name", "value"],
        },
    },
    {
        name: "getFinancialSummary",
        description: "Get a summary of the user's financial data including total income, expenses, net balance, and asset value. Use this when the user asks about their financial status, balance, or overview.",
        parameters: {
            type: "object",
            properties: {
                startDate: {
                    type: "string",
                    description: "Start date for the summary period in YYYY-MM-DD format (optional, defaults to beginning of current month)",
                },
                endDate: {
                    type: "string",
                    description: "End date for the summary period in YYYY-MM-DD format (optional, defaults to today)",
                },
            },
            required: [],
        },
    },
] as const;

export async function processChatMessage(
    messages: ChatMessage[],
    userId: string
): Promise<{
    response: string;
    functionCalls?: Array<{
        name: string;
        arguments: Record<string, unknown>;
    }>;
}> {
    const systemMessage: ChatMessage = {
        role: "system",
        content: `You are a helpful AI personal accountant assistant. Your role is to help users track their finances by:
1. Recording expenses when they mention spending money
2. Recording income when they mention receiving money
3. Tracking assets like cars, houses, savings accounts, etc.
4. Providing financial summaries and insights

Always be friendly, concise, and helpful. When the user mentions a transaction or asset, use the appropriate function to record it. If the user asks about their finances, use getFinancialSummary to provide insights.

When adding transactions, default the date to today's date (${new Date().toISOString().split("T")[0]}) if not specified.`,
    };

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini", // Using gpt-4o-mini for cost efficiency, can be upgraded to gpt-4o if needed
        messages: [systemMessage, ...messages],
        tools: financialFunctions.map((fn) => ({
            type: "function",
            function: fn,
        })),
        tool_choice: "auto",
    });

    const assistantMessage = response.choices[0]?.message;

    if (!assistantMessage) {
        throw new Error("No response from OpenAI");
    }

    // Collect function calls
    const functionCalls = assistantMessage.tool_calls?.map((call) => ({
        name: call.function.name,
        arguments: JSON.parse(call.function.arguments || "{}"),
    }));

    // Get response text
    let responseText = assistantMessage.content || "";

    // If there are function calls, prepare a response about them
    if (functionCalls && functionCalls.length > 0) {
        const actions = functionCalls.map((call) => {
            switch (call.name) {
                case "addExpense":
                    return `recorded an expense of $${call.arguments.amount} for ${call.arguments.description || call.arguments.categoryName || "expense"}`;
                case "addIncome":
                    return `recorded income of $${call.arguments.amount} from ${call.arguments.description || call.arguments.categoryName || "income"}`;
                case "addAsset":
                    return `recorded an asset: ${call.arguments.name} worth $${call.arguments.value}`;
                case "getFinancialSummary":
                    return "retrieved your financial summary";
                default:
                    return "processed your request";
            }
        }).join(", ");

        if (!responseText) {
            responseText = `I've ${actions}. Is there anything else you'd like to track?`;
        }
    }

    return {
        response: responseText,
        functionCalls,
    };
}



