import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import admin from '@/lib/firebase-admin';
import { verifyAuth, validateBody, sanitize, handleError, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// GET /api/subs - Fetch user's subscriptions
export async function GET(req: NextRequest) {
  try {
    const userId = await verifyAuth(req);
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get('filter');
    const sort = searchParams.get('sort');

    let query: admin.firestore.Query = db.collection('subscriptions').where('userId', '==', userId);

    if (filter) {
      query = query.where('category', '==', filter);
    }
    if (sort) {
      query = query.orderBy('renewalDate', sort === 'asc' ? 'asc' : 'desc');
    }

    const snapshot = await query.get();
    const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return NextResponse.json(data);
  } catch (error) {
    return handleError(error);
  }
}

// POST /api/subs - Add a new subscription
export async function POST(req: NextRequest) {
    const subSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters."),
        cost: z.coerce.number().positive("Cost must be a positive number."),
        renewalDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
            message: "Invalid date format",
        }),
        category: z.enum(['streaming', 'music', 'saas', 'other']),
        notes: z.string().optional(),
    });

  try {
    const userId = await verifyAuth(req);
    const rawBody = await validateBody(req, subSchema);
    const sanitizedBody = sanitize(rawBody);

    const newSub = {
      ...sanitizedBody,
      userId,
      renewalDate: admin.firestore.Timestamp.fromDate(new Date(sanitizedBody.renewalDate)),
      dateAdded: admin.firestore.Timestamp.now(),
      status: 'active',
      detectedVia: 'manual',
      usage: Array(7).fill(false)
    };

    const docRef = await db.collection('subscriptions').add(newSub);

    return NextResponse.json({ id: docRef.id, ...newSub }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
