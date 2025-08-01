import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import admin from '@/lib/firebase-admin';
import { verifyAuth, validateBody, sanitize, handleError, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// Helper to verify subscription ownership
async function verifyOwnership(userId: string, subId: string): Promise<admin.firestore.DocumentSnapshot> {
    const docRef = db.collection('subscriptions').doc(subId);
    const doc = await docRef.get();
    if (!doc.exists || doc.data()?.userId !== userId) {
      throw new ApiError(404, 'Subscription not found or access denied.');
    }
    return doc;
}

// PUT /api/subs/[id] - Update a subscription
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
    const subUpdateSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters.").optional(),
        cost: z.coerce.number().positive("Cost must be a positive number.").optional(),
        renewalDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
            message: "Invalid date format",
        }).optional(),
        category: z.enum(['streaming', 'music', 'saas', 'other']).optional(),
        notes: z.string().optional(),
        usage: z.array(z.boolean()).optional(),
    }).partial();

  try {
    const userId = await verifyAuth(req);
    await verifyOwnership(userId, params.id);
    const rawBody = await validateBody(req, subUpdateSchema);
    
    // Ensure renewalDate is converted to a Timestamp if present
    if (rawBody.renewalDate) {
        rawBody.renewalDate = admin.firestore.Timestamp.fromDate(new Date(rawBody.renewalDate)) as any;
    }

    const sanitizedBody = sanitize(rawBody);

    const docRef = db.collection('subscriptions').doc(params.id);
    await docRef.update(sanitizedBody);

    const updatedDoc = await docRef.get();

    return NextResponse.json({ id: updatedDoc.id, ...updatedDoc.data() });
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/subs/[id] - "Slash" (cancel) a subscription
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userId = await verifyAuth(req);
    const doc = await verifyOwnership(userId, params.id);
    const docRef = db.collection('subscriptions').doc(params.id);

    await docRef.update({ status: 'cancelled' });

    // Gamification logic
    const userDocRef = db.collection('users').doc(userId);
    const userDoc = await userDocRef.get();
    const currentLevel = userDoc.data()?.level || 0;
    const newLevel = currentLevel + 1; // Example: increment level by 1 for each cancellation
    await userDocRef.update({ level: newLevel });


    return NextResponse.json({ success: true, savings: doc.data()?.cost });
  } catch (error) {
    return handleError(error);
  }
}
