import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, validateBody, sanitize, ApiError } from '@/lib/api-utils';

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
async function updateSubscription(req: NextRequest, { params }: { params: { id: string } }) {
    const subUpdateSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters.").optional(),
        cost: z.coerce.number().positive("Cost must be a positive number.").optional(),
        renewalDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
            message: "Invalid date format",
        }).optional(),
        category: z.enum(['streaming', 'music', 'saas', 'other']).optional(),
        notes: z.string().optional().default(''),
        usage: z.array(z.boolean()).optional(),
    }).partial();

    const userId = await verifyAuth(req);
    await verifyOwnership(userId, params.id);
    const rawBody = await validateBody(req, subUpdateSchema);
    
    let updateData: Record<string, any> = { ...rawBody };
    // Ensure renewalDate is converted to a Timestamp if present
    if (rawBody.renewalDate) {
        updateData.renewalDate = admin.firestore.Timestamp.fromDate(new Date(rawBody.renewalDate));
    }

    const sanitizedBody = sanitize(updateData);

    const docRef = db.collection('subscriptions').doc(params.id);
    await docRef.update(sanitizedBody);

    const updatedDocSnap = await docRef.get();
    const updatedDoc = updatedDocSnap.data()
    return NextResponse.json({ 
        id: updatedDocSnap.id, 
        ...updatedDoc,
        renewalDate: (updatedDoc?.renewalDate as admin.firestore.Timestamp).toDate().toISOString(),
        dateAdded: (updatedDoc?.dateAdded as admin.firestore.Timestamp).toDate().toISOString(),
     });
}

// DELETE /api/subs/[id] - "Slash" (cancel) a subscription
async function deleteSubscription(req: NextRequest, { params }: { params: { id: string } }) {
    const userId = await verifyAuth(req);
    const doc = await verifyOwnership(userId, params.id);
    const docRef = db.collection('subscriptions').doc(params.id);
    const cost = doc.data()?.cost || 0;

    await docRef.update({ status: 'cancelled' });

    // Gamification logic
    const userDocRef = db.collection('users').doc(userId);
    
    await db.runTransaction(async (transaction) => {
        const userDoc = await transaction.get(userDocRef);
        if (!userDoc.exists) {
            throw new ApiError(404, "User not found");
        }
        const currentLevel = userDoc.data()?.level || 0;
        const newLevel = currentLevel + 1; // Example: increment level by 1 for each cancellation
        transaction.update(userDocRef, { level: newLevel });
    });

    return NextResponse.json({ success: true, savings: cost });
}

export const PUT = apiHandler(updateSubscription);
export const DELETE = apiHandler(deleteSubscription);
