import { db } from "@/db";
import { transaction, category, asset } from "@/db/schema/financial";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { CreateTransactionInput, CreateCategoryInput, CreateAssetInput, TransactionType } from "@/lib/types/financial";

export class TransactionService {
    /**
     * Find or create a category for the user
     */
    static async findOrCreateCategory(
        userId: string,
        name: string,
        type: "expense" | "income"
    ) {
        // Normalize category name (lowercase, trim)
        const normalizedName = name.toLowerCase().trim();

        // Try to find existing category
        const existing = await db
            .select()
            .from(category)
            .where(
                and(
                    eq(category.userId, userId),
                    eq(category.name, normalizedName),
                    eq(category.type, type)
                )
            )
            .limit(1);

        if (existing.length > 0) {
            return existing[0];
        }

        // Create new category
        const newCategory = {
            id: nanoid(),
            userId,
            name: normalizedName,
            type,
            createdAt: new Date(),
        };

        await db.insert(category).values(newCategory);
        return newCategory;
    }

    /**
     * Create a new transaction
     */
    static async createTransaction(
        userId: string,
        input: CreateTransactionInput
    ) {
        let categoryId: string | null = null;

        // Handle category (use categoryId if provided, otherwise find or create by name)
        if (input.categoryId) {
            categoryId = input.categoryId;
        } else if (input.categoryName) {
            const cat = await this.findOrCreateCategory(
                userId,
                input.categoryName,
                input.type
            );
            categoryId = cat.id;
        }

        const newTransaction = {
            id: nanoid(),
            userId,
            amount: input.amount.toString(),
            date: input.date,
            categoryId,
            assetId: input.assetId || null,
            description: input.description || null,
            type: input.type,
            createdAt: new Date(),
        };

        await db.insert(transaction).values(newTransaction);
        return newTransaction;
    }

    /**
     * Get all transactions for a user with optional filters
     */
    static async getUserTransactions(
        userId: string,
        options?: {
            startDate?: string;
            endDate?: string;
            categoryId?: string;
            type?: TransactionType;
        }
    ) {
        const conditions = [eq(transaction.userId, userId)];

        if (options?.startDate) {
            conditions.push(gte(transaction.date, options.startDate));
        }
        if (options?.endDate) {
            conditions.push(lte(transaction.date, options.endDate));
        }
        if (options?.categoryId) {
            conditions.push(eq(transaction.categoryId, options.categoryId));
        }
        if (options?.type) {
            conditions.push(eq(transaction.type, options.type));
        }

        return await db
            .select()
            .from(transaction)
            .where(and(...conditions))
            .orderBy(desc(transaction.date));
    }

    /**
     * Create a new category
     */
    static async createCategory(
        userId: string,
        input: CreateCategoryInput
    ) {
        const newCategory = {
            id: nanoid(),
            userId,
            name: input.name.toLowerCase().trim(),
            type: input.type,
            createdAt: new Date(),
        };

        await db.insert(category).values(newCategory);
        return newCategory;
    }

    /**
     * Get all categories for a user
     */
    static async getUserCategories(userId: string) {
        return await db
            .select()
            .from(category)
            .where(eq(category.userId, userId));
    }

    /**
     * Create a new asset
     */
    static async createAsset(userId: string, input: CreateAssetInput) {
        const newAsset = {
            id: nanoid(),
            userId,
            name: input.name,
            value: input.value.toString(),
            acquiredDate: input.acquiredDate || null,
            createdAt: new Date(),
        };

        await db.insert(asset).values(newAsset);
        return newAsset;
    }

    /**
     * Get all assets for a user
     */
    static async getUserAssets(userId: string) {
        return await db
            .select()
            .from(asset)
            .where(eq(asset.userId, userId));
    }

    /**
     * Get financial summary for dashboard
     */
    static async getFinancialSummary(
        userId: string,
        options?: {
            startDate?: string;
            endDate?: string;
        }
    ) {
        const transactions = await this.getUserTransactions(userId, {
            startDate: options?.startDate,
            endDate: options?.endDate,
        });

        const incomeTransactions = transactions.filter(t => t.type === "income");
        const expenseTransactions = transactions.filter(t => t.type === "expense");

        const totalIncome = incomeTransactions.reduce(
            (sum, t) => sum + parseFloat(t.amount),
            0
        );
        const totalExpenses = expenseTransactions.reduce(
            (sum, t) => sum + parseFloat(t.amount),
            0
        );

        const assets = await this.getUserAssets(userId);
        const assetValue = assets.reduce(
            (sum, a) => sum + parseFloat(a.value),
            0
        );

        return {
            totalIncome: totalIncome.toFixed(2),
            totalExpenses: totalExpenses.toFixed(2),
            netBalance: (totalIncome - totalExpenses).toFixed(2),
            assetValue: assetValue.toFixed(2),
        };
    }
}

