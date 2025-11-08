import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { transactions, categories } from '@/db/schema/financial';
import { auth } from '@/lib/auth';
import { eq, and, desc, gte, lte } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const type = searchParams.get('type');

    // Build where conditions dynamically
    const conditions = [eq(transactions.userId, session.user.id)];
    
    if (startDate) {
      conditions.push(gte(transactions.date, new Date(startDate)));
    }

    if (endDate) {
      conditions.push(lte(transactions.date, new Date(endDate)));
    }

    if (type && (type === 'expense' || type === 'income')) {
      conditions.push(eq(transactions.type, type));
    }

    const userTransactions = await db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        type: transactions.type,
        date: transactions.date,
        description: transactions.description,
        category: {
          id: categories.id,
          name: categories.name,
          type: categories.type,
        },
        createdAt: transactions.createdAt,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(transactions.date));

    return NextResponse.json({
      transactions: userTransactions.map(t => ({
        ...t,
        amount: parseFloat(t.amount),
      })),
    });

  } catch (error) {
    console.error('Transactions API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
