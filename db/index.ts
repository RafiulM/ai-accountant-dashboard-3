import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as authSchema from './schema/auth';
import * as financeSchema from './schema/finance';

// Combine all schemas
export const schema = {
    ...authSchema,
    ...financeSchema,
};

// Create database instance with schema
export const db = drizzle(process.env.DATABASE_URL!, { schema });

// Export all tables for convenience
export * from './schema/auth';
export * from './schema/finance';