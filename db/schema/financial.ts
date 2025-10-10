import { pgTable, text, timestamp, decimal, integer, index, primaryKey } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { relations } from "drizzle-orm";

export const categories = pgTable("categories", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  type: text("type", { enum: ["expense", "income"] }).notNull(),
  color: text("color").notNull().$defaultFn(() => "#3b82f6"),
  icon: text("icon").$defaultFn(() => "circle"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  isDefault: text("is_default", { enum: ["true", "false"] }).notNull().$defaultFn(() => "false"),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  userIdIdx: index("categories_user_id_idx").on(table.userId),
  nameTypeIdx: index("categories_name_type_idx").on(table.name, table.type),
}));

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  type: text("type", { enum: ["expense", "income"] }).notNull(),
  categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }),
  description: text("description"),
  date: timestamp("date", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  userIdIdx: index("transactions_user_id_idx").on(table.userId),
  dateIdx: index("transactions_date_idx").on(table.date),
  typeIdx: index("transactions_type_idx").on(table.type),
  categoryIdIdx: index("transactions_category_id_idx").on(table.categoryId),
  userIdDateIdx: index("transactions_user_id_date_idx").on(table.userId, table.date),
}));

export const assets = pgTable("assets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type", { 
    enum: ["cash", "bank_account", "investment", "property", "vehicle", "other"] 
  }).notNull(),
  currentValue: decimal("current_value", { precision: 15, scale: 2 }).notNull(),
  initialValue: decimal("initial_value", { precision: 15, scale: 2 }),
  purchaseDate: timestamp("purchase_date", { mode: "date" }),
  description: text("description"),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  userIdIdx: index("assets_user_id_idx").on(table.userId),
  typeIdx: index("assets_type_idx").on(table.type),
  userIdTypeIdx: index("assets_user_id_type_idx").on(table.userId, table.type),
}));

export const budgets = pgTable("budgets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  categoryId: text("category_id").references(() => categories.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  period: text("period", { enum: ["monthly", "yearly"] }).notNull().$defaultFn(() => "monthly"),
  startDate: timestamp("start_date", { mode: "date" }).notNull(),
  endDate: timestamp("end_date", { mode: "date" }).notNull(),
  isActive: text("is_active", { enum: ["true", "false"] }).notNull().$defaultFn(() => "true"),
  createdAt: timestamp("created_at").$defaultFn(() => new Date()).notNull(),
  updatedAt: timestamp("updated_at").$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  userIdIdx: index("budgets_user_id_idx").on(table.userId),
  categoryIdIdx: index("budgets_category_id_idx").on(table.categoryId),
  userIdCategoryIdx: index("budgets_user_id_category_idx").on(table.userId, table.categoryId),
}));

export const insights = pgTable("insights", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  type: text("type", { 
    enum: ["spending_trend", "budget_alert", "savings_opportunity", "expense_pattern", "income_analysis"] 
  }).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  priority: text("priority", { enum: ["low", "medium", "high"] }).notNull().$defaultFn(() => "medium"),
  isRead: text("is_read", { enum: ["true", "false"] }).notNull().$defaultFn(() => "false"),
  data: text("data"), // JSON string for additional data
  createdAt: timestamp("created_at").$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  userIdIdx: index("insights_user_id_idx").on(table.userId),
  typeIdx: index("insights_type_idx").on(table.type),
  userIdTypeIdx: index("insights_user_id_type_idx").on(table.userId, table.type),
  userIdReadIdx: index("insights_user_id_read_idx").on(table.userId, table.isRead),
}));

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
  budgets: many(budgets),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(user, {
    fields: [transactions.userId],
    references: [user.id],
  }),
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
}));

export const assetsRelations = relations(assets, ({ one }) => ({
  user: one(user, {
    fields: [assets.userId],
    references: [user.id],
  }),
}));

export const budgetsRelations = relations(budgets, ({ one, many }) => ({
  user: one(user, {
    fields: [budgets.userId],
    references: [user.id],
  }),
  category: one(categories, {
    fields: [budgets.categoryId],
    references: [categories.id],
  }),
}));

export const insightsRelations = relations(insights, ({ one }) => ({
  user: one(user, {
    fields: [insights.userId],
    references: [user.id],
  }),
}));

// Types for use in the application
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type Asset = typeof assets.$inferSelect;
export type NewAsset = typeof assets.$inferInsert;
export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
export type Insight = typeof insights.$inferSelect;
export type NewInsight = typeof insights.$inferInsert;