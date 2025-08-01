import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, verifyAuth, ApiError } from '@/lib/api-utils';
import { scanTransactionsFromPlaid } from '@/ai/flows/scan-plaid';
import admin from '@/lib/firebase-admin';
import { decrypt } from '@/lib/encryption';

const db = admin.firestore();

async function scanPlaidForSubscriptions(req: NextRequest) {
  const userId = await verifyAuth(req);
  
  const userDoc = await db.collection('users').doc(userId).get();
  const prefs = userDoc.data()?.prefs;

  if (!prefs?.plaidConsent || !prefs?.plaidAccessToken) {
    throw new ApiError(400, "Plaid integration is not enabled for this user.");
  }
  
  try {
    let accessToken: string;
    try {
        accessToken = decrypt(prefs.plaidAccessToken);
    } catch (e) {
        console.error("Plaid token decryption failed:", e);
        throw new ApiError(500, "Could not decrypt Plaid access token. Please reconnect your bank account.");
    }
    const result = await scanTransactionsFromPlaid({ userId, accessToken });
    
    // Here you would typically check for existing subscriptions before adding new ones
    // to avoid duplicates. For this implementation, we assume new ones are added directly.
    const subsToAdd = result.subscriptions;

    if (subsToAdd && subsToAdd.length > 0) {
      const batch = db.batch();
      subsToAdd.forEach(sub => {
        const subRef = db.collection('subscriptions').doc(); 
        batch.set(subRef, {
          ...sub,
          userId,
          renewalDate: admin.firestore.Timestamp.fromDate(new Date(sub.renewalDate)),
          dateAdded: admin.firestore.Timestamp.now(),
          status: 'active',
          detectedVia: 'plaid',
          usage: Array(7).fill(false)
        });
      });
      await batch.commit();
    }
    
    return NextResponse.json({ subscriptions: result.subscriptions });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("AI Plaid scanning failed: ", error);
    throw new ApiError(500, "Failed to scan Plaid transactions for subscriptions.");
  }
}

export const POST = apiHandler(scanPlaidForSubscriptions);