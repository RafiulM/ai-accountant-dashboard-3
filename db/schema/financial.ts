import { pgTable, text, timestamp, numeric, date } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const category = pgTable("category", {
    id: text("id").primaryKey(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type").$type<"expense" | "income">().notNull(),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

export const asset = pgTable("asset", {
    id: text("id").primaryKey(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    value: numeric("value", { precision: 12, scale: 2 }).notNull(),
    acquiredDate: date("acquired_date"),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
});

export const transaction = pgTable("transaction", {
    id: text("id").primaryKey(),
    userId: text("user_id")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    date: date("date").notNull(),
    categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
    assetId: text("asset_id").references(() => asset.id, { onDelete: "set null" }),
    description: text("description"),
    type: text("type").$type<"expense" | "income">().notNull(),
    createdAt: timestamp("created_at")
        .$defaultFn(() => new Date())
        .notNull(),
});



