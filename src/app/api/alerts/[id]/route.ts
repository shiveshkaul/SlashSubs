import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { verifyAuth, handleError, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// POST /api/alerts/[id]/read - Mark an alert as read
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userId = await verifyAuth(req);
    const alertRef = db.collection('alerts').doc(params.id);
    const alertDoc = await alertRef.get();

    if (!alertDoc.exists) {
        throw new ApiError(404, "Alert not found");
    }

    const subRef = db.collection('subscriptions').doc(alertDoc.data()?.subId);
    const subDoc = await subRef.get();
    
    if (!subDoc.exists || subDoc.data()?.userId !== userId) {
        throw new ApiError(403, "Access to alert denied.");
    }
    
    await alertRef.update({ read: true });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleError(error);
  }
}
