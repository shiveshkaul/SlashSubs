import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, ApiError } from '@/lib/api-utils';

const db = admin.firestore();

// GET /api/alerts - Fetch user's alerts
async function getAlerts(req: NextRequest) {
  const userId = await verifyAuth(req);
  const { searchParams } = new URL(req.url);
  const unread = searchParams.get('unread') === 'true';

  // This query relies on Firestore security rules to ensure a user can only access alerts
  // for subscriptions they own. The rules check if alert.subId's subscription has the correct userId.
  
  // First, get all subscriptions for the user
  const subsSnapshot = await db.collection('subscriptions').where('userId', '==', userId).get();
  if (subsSnapshot.empty) {
    return NextResponse.json([]);
  }
  const subIds = subsSnapshot.docs.map(doc => doc.id);

  // Then, query alerts based on those subscription IDs
  let alertsQuery: admin.firestore.Query = db.collection('alerts').where('subId', 'in', subIds);

  if (unread) {
    alertsQuery = alertsQuery.where('read', '==', false);
  }

  alertsQuery = alertsQuery.orderBy('timestamp', 'desc');

  const alertsSnapshot = await alertsQuery.get();
  const alerts = alertsSnapshot.docs.map(doc => {
      const data = doc.data();
      return { 
          id: doc.id, 
          ...data,
          timestamp: data.timestamp.toDate().toISOString()
        };
    });

  return NextResponse.json(alerts);
}

export const GET = apiHandler(getAlerts);
