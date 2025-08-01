import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, validateBody, sanitize, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// GET /api/subs - Fetch user's subscriptions
async function getSubscriptions(req: NextRequest) {
  const userId = await verifyAuth(req);
  const { searchParams } = new URL(req.url);
  const filter = searchParams.get('filter');
  const sort = searchParams.get('sort');

  let query: admin.firestore.Query = db.collection('subscriptions').where('userId', '==', userId);

  if (filter) {
    query = query.where('category', '==', filter);
  }
  
  // Apply sorting
  if (sort) {
    query = query.orderBy('renewalDate', sort === 'asc' ? 'asc' : 'desc');
  } else {
    // Default sort by renewalDate if no sort is specified
    query = query.orderBy('renewalDate', 'asc');
  }


  const snapshot = await query.get();
  const data = snapshot.docs.map(doc => {
    const docData = doc.data();
    // Safely handle timestamp conversions
    const renewalDate = docData.renewalDate?.toDate ? docData.renewalDate.toDate().toISOString() : new Date().toISOString();
    const dateAdded = docData.dateAdded?.toDate ? docData.dateAdded.toDate().toISOString() : new Date().toISOString();

    return { 
      id: doc.id, 
      ...docData,
      renewalDate,
      dateAdded,
    };
  });

  return NextResponse.json(data);
}

// POST /api/subs - Add a new subscription
async function addSubscription(req: NextRequest) {
    const subSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters."),
        cost: z.coerce.number().positive("Cost must be a positive number."),
        renewalDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
            message: "Invalid date format",
        }),
        category: z.enum(['streaming', 'music', 'saas', 'other']),
        notes: z.string().optional(),
    });

  const userId = await verifyAuth(req);
  const rawBody = await validateBody(req, subSchema);
  const sanitizedBody = sanitize(rawBody);

  const newSubData = {
    ...sanitizedBody,
    userId,
    renewalDate: admin.firestore.Timestamp.fromDate(new Date(sanitizedBody.renewalDate)),
    dateAdded: admin.firestore.Timestamp.now(),
    status: 'active',
    detectedVia: 'manual',
    usage: Array(7).fill(false)
  };

  const docRef = await db.collection('subscriptions').add(newSubData);
  const newSub = await docRef.get();
  const newSubDoc = newSub.data()
  
  return NextResponse.json({ 
    id: docRef.id, 
    ...newSubDoc,
    renewalDate: (newSubDoc?.renewalDate as admin.firestore.Timestamp).toDate().toISOString(),
    dateAdded: (newSubDoc?.dateAdded as admin.firestore.Timestamp).toDate().toISOString(),
  }, { status: 201 });
}

export const GET = apiHandler(getSubscriptions);
export const POST = apiHandler(addSubscription);