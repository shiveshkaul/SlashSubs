import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// POST /api/alerts/[id]/read - Mark an alert as read
async function markAlertAsRead(req: NextRequest, { params }: { params: { id: string } }) {
  
    const userId = await verifyAuth(req);
    const alertRef = db.collection('alerts').doc(params.id);
    const alertDoc = await alertRef.get();

    if (!alertDoc.exists) {
        throw new ApiError(404, "Alert not found");
    }

    // Verify ownership via the subscription document
    const subRef = db.collection('subscriptions').doc(alertDoc.data()?.subId);
    const subDoc = await subRef.get();
    
    if (!subDoc.exists || subDoc.data()?.userId !== userId) {
        throw new ApiError(403, "Access to alert denied.");
    }
    
    await alertRef.update({ read: true });

    return NextResponse.json({ success: true });
}

export const POST = apiHandler(markAlertAsRead);
