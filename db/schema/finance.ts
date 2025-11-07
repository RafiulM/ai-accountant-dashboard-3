import { pgTable, text, timestamp, numeric, date, uuid, pgEnum } from "drizzle-orm/pg-core";
import { user } from "./auth";

// Enums
export const transactionTypeEnum = pgEnum("transaction_type", ["expense", "income"]);
export const budgetPeriodEnum = pgEnum("budget_period", ["weekly", "monthly", "quarterly", "yearly"]);
export const recurringFrequencyEnum = pgEnum("recurring_frequency", ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"]);
export const chatRoleEnum = pgEnum("chat_role", ["user", "assistant", "system"]);

// Categories table
export const categories = pgTable("categories", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: transactionTypeEnum("type").notNull(),
    icon: text("icon").default("📁"),
    color: text("color").default("#3b82f6"),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

// Transactions table
export const transactions = pgTable("transactions", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    date: date("date").notNull(),
    type: transactionTypeEnum("type").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    description: text("description"),
    notes: text("notes"),
    recurringTransactionId: uuid("recurring_transaction_id").references(() => recurringTransactions.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
    updatedAt: timestamp("updated_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

// Budgets table
export const budgets = pgTable("budgets", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    period: budgetPeriodEnum("period").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    alertThreshold: numeric("alert_threshold", { precision: 5, scale: 2 }).default("80"), // percentage
    isActive: text("is_active").default("true").notNull(),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
    updatedAt: timestamp("updated_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

// Recurring Transactions table
export const recurringTransactions = pgTable("recurring_transactions", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    type: transactionTypeEnum("type").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    description: text("description").notNull(),
    frequency: recurringFrequencyEnum("frequency").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    nextDate: date("next_date").notNull(),
    isActive: text("is_active").default("true").notNull(),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
    updatedAt: timestamp("updated_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

// Chat Messages table
export const chatMessages = pgTable("chat_messages", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    role: chatRoleEnum("role").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
});
