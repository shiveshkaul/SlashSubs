import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, validateBody, sanitize, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

const subSchema = z.object({
    name: z.string().min(2),
    cost: z.coerce.number().positive(),
    renewalDate: z.string().refine((date) => !isNaN(Date.parse(date))),
    category: z.enum(['streaming', 'music', 'saas', 'other']),
});

const batchSchema = z.array(subSchema);

// POST /api/subs/batch - Add multiple new subscriptions
async function addBatchSubscriptions(req: NextRequest) {
  const userId = await verifyAuth(req);
  const rawBody = await validateBody(req, batchSchema);
  const sanitizedSubs = rawBody.map(sub => sanitize(sub));

  try {
    const batch = db.batch();

    sanitizedSubs.forEach(sub => {
        const docRef = db.collection('subscriptions').doc();
        const newSubData = {
            ...sub,
            userId,
            renewalDate: admin.firestore.Timestamp.fromDate(new Date(sub.renewalDate)),
            dateAdded: admin.firestore.Timestamp.now(),
            status: 'active',
            detectedVia: 'manual', // or could be passed in body
            usage: Array(7).fill(false)
        };
        batch.set(docRef, newSubData);
    });

    await batch.commit();
    
    return NextResponse.json({ success: true, added: sanitizedSubs.length }, { status: 201 });

  } catch (error) {
    console.error("Batch subscription error:", error);
    throw new ApiError(500, "Could not add subscriptions.");
  }
}

export const POST = apiHandler(addBatchSubscriptions);
