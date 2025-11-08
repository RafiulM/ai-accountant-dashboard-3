import { pgTable, text, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const transactionTypeEnum = pgEnum("transaction_type", [
  "expense",
  "income",
  "asset",
]);

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  type: transactionTypeEnum("type").notNull(),
  amount: numeric("amount", { precision: 19, scale: 4 }).notNull(),
  category: text("category"),
  description: text("description"),
  date: timestamp("date").notNull(),
  createdAt: timestamp("created_at")
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: timestamp("updated_at")
    .$defaultFn(() => new Date())
    .notNull(),
});



