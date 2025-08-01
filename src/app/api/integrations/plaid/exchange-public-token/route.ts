import { NextRequest, NextResponse } from 'next/server';
import { PlaidApi, Configuration, PlaidEnvironments } from 'plaid';
import { apiHandler, verifyAuth, validateBody, ApiError } from '@/lib/api-utils';
import admin from '@/lib/firebase-admin';
import { z } from 'zod';
import { encrypt } from '@/lib/encryption';

const db = admin.firestore();

const plaidClient = new PlaidApi(new Configuration({
    basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
    baseOptions: {
        headers: {
            'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
            'PLAID-SECRET': process.env.PLAID_SECRET,
        },
    },
}));

const tokenSchema = z.object({
  public_token: z.string(),
});

async function exchangePublicToken(req: NextRequest) {
    const userId = await verifyAuth(req);
    const { public_token } = await validateBody(req, tokenSchema);
    
    try {
        const response = await plaidClient.itemPublicTokenExchange({ public_token });
        const accessToken = response.data.access_token;
        const itemId = response.data.item_id;

        // Encrypt and store the access token securely
        const encryptedAccessToken = encrypt(accessToken);

        const userDocRef = db.collection('users').doc(userId);
        const userDoc = await userDocRef.get();
        const currentPrefs = userDoc.data()?.prefs || {};

        await userDocRef.set({
            prefs: {
                ...currentPrefs,
                plaidConsent: true,
                plaidAccessToken: encryptedAccessToken,
            }
        }, { merge: true });
        
        return NextResponse.json({ success: true, item_id: itemId });

    } catch (error) {
        console.error("Plaid public token exchange failed:", error);
        throw new ApiError(500, "Failed to exchange Plaid public token.");
    }
}

export const POST = apiHandler(exchangePublicToken);
