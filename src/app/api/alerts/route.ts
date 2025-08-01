import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { verifyAuth, handleError, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// GET /api/alerts - Fetch user's alerts
export async function GET(req: NextRequest) {
  try {
    const userId = await verifyAuth(req);
    
    // This query is inefficient and not secure on its own.
    // Firestore Security Rules are the primary mechanism for ensuring a user can only access their own data.
    // The rule for alerts checks if the aler's subId belongs to the requesting user.
    // A better data model would be to store alerts in a subcollection under the user.
    
    const subsSnapshot = await db.collection('subscriptions').where('userId', '==', userId).get();
    const subIds = subsSnapshot.docs.map(doc => doc.id);

    if (subIds.length === 0) {
        return NextResponse.json([]);
    }

    const alertsSnapshot = await db.collection('alerts').where('subId', 'in', subIds).orderBy('timestamp', 'desc').get();
    const alerts = alertsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    return NextResponse.json(alerts);
  } catch (error) {
    return handleError(error);
  }
}
