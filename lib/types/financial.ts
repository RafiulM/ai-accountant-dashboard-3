import { z } from "zod";

export const TransactionTypeSchema = z.enum(["expense", "income"]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const CategoryTypeSchema = z.enum(["expense", "income"]);
export type CategoryType = z.infer<typeof CategoryTypeSchema>;

export const TransactionSchema = z.object({
    id: z.string(),
    userId: z.string(),
    amount: z.string(), // numeric as string from DB
    date: z.string(), // date as string
    categoryId: z.string().nullable(),
    assetId: z.string().nullable(),
    description: z.string().nullable(),
    type: TransactionTypeSchema,
    createdAt: z.date(),
});

export const CategorySchema = z.object({
    id: z.string(),
    userId: z.string(),
    name: z.string(),
    type: CategoryTypeSchema,
    createdAt: z.date(),
});

export const AssetSchema = z.object({
    id: z.string(),
    userId: z.string(),
    name: z.string(),
    value: z.string(), // numeric as string from DB
    acquiredDate: z.string().nullable(), // date as string
    createdAt: z.date(),
});

export const CreateTransactionInputSchema = z.object({
    amount: z.number().positive(),
    date: z.string(), // ISO date string
    categoryId: z.string().nullable().optional(),
    categoryName: z.string().optional(), // Will create category if provided
    assetId: z.string().nullable().optional(),
    description: z.string().optional(),
    type: TransactionTypeSchema,
});

export const CreateCategoryInputSchema = z.object({
    name: z.string().min(1),
    type: CategoryTypeSchema,
});

export const CreateAssetInputSchema = z.object({
    name: z.string().min(1),
    value: z.number().positive(),
    acquiredDate: z.string().optional(), // ISO date string
});

export const DashboardOverviewSchema = z.object({
    totalIncome: z.string(),
    totalExpenses: z.string(),
    netBalance: z.string(),
    assetValue: z.string(),
    period: z.object({
        start: z.string().optional(),
        end: z.string().optional(),
    }).optional(),
});

export type Transaction = z.infer<typeof TransactionSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Asset = z.infer<typeof AssetSchema>;
export type CreateTransactionInput = z.infer<typeof CreateTransactionInputSchema>;
export type CreateCategoryInput = z.infer<typeof CreateCategoryInputSchema>;
export type CreateAssetInput = z.infer<typeof CreateAssetInputSchema>;
export type DashboardOverview = z.infer<typeof DashboardOverviewSchema>;



