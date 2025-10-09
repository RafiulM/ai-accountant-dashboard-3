CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"color" text NOT NULL DEFAULT '#3b82f6',
	"icon" text DEFAULT 'circle',
	"user_id" text NOT NULL,
	"is_default" text NOT NULL DEFAULT 'false',
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"amount" numeric(12,2) NOT NULL,
	"type" text NOT NULL,
	"category_id" text,
	"description" text,
	"date" date NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"current_value" numeric(15,2) NOT NULL,
	"initial_value" numeric(15,2),
	"purchase_date" date,
	"description" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"category_id" text,
	"amount" numeric(12,2) NOT NULL,
	"period" text NOT NULL DEFAULT 'monthly',
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"is_active" text NOT NULL DEFAULT 'true',
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insights" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"priority" text NOT NULL DEFAULT 'medium',
	"is_read" text NOT NULL DEFAULT 'false',
	"data" text,
	"created_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE INDEX "categories_user_id_idx" ON "categories" ("user_id");
--> statement-breakpoint
CREATE INDEX "categories_name_type_idx" ON "categories" ("name", "type");
--> statement-breakpoint
CREATE INDEX "transactions_user_id_idx" ON "transactions" ("user_id");
--> statement-breakpoint
CREATE INDEX "transactions_date_idx" ON "transactions" ("date");
--> statement-breakpoint
CREATE INDEX "transactions_type_idx" ON "transactions" ("type");
--> statement-breakpoint
CREATE INDEX "transactions_category_id_idx" ON "transactions" ("category_id");
--> statement-breakpoint
CREATE INDEX "transactions_user_id_date_idx" ON "transactions" ("user_id", "date");
--> statement-breakpoint
CREATE INDEX "assets_user_id_idx" ON "assets" ("user_id");
--> statement-breakpoint
CREATE INDEX "assets_type_idx" ON "assets" ("type");
--> statement-breakpoint
CREATE INDEX "assets_user_id_type_idx" ON "assets" ("user_id", "type");
--> statement-breakpoint
CREATE INDEX "budgets_user_id_idx" ON "budgets" ("user_id");
--> statement-breakpoint
CREATE INDEX "budgets_category_id_idx" ON "budgets" ("category_id");
--> statement-breakpoint
CREATE INDEX "budgets_user_id_category_idx" ON "budgets" ("user_id", "category_id");
--> statement-breakpoint
CREATE INDEX "insights_user_id_idx" ON "insights" ("user_id");
--> statement-breakpoint
CREATE INDEX "insights_type_idx" ON "insights" ("type");
--> statement-breakpoint
CREATE INDEX "insights_user_id_type_idx" ON "insights" ("user_id", "type");
--> statement-breakpoint
CREATE INDEX "insights_user_id_read_idx" ON "insights" ("user_id", "is_read");
--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "assets" ADD CONSTRAINT "assets_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "insights" ADD CONSTRAINT "insights_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;