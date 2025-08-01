import { NextRequest, NextResponse } from 'next/server';
import { PlaidApi, Configuration, PlaidEnvironments, Products, CountryCode } from 'plaid';
import { apiHandler, verifyAuth, ApiError } from '@/lib/api-utils';
import admin from '@/lib/firebase-admin';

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

async function createLinkToken(req: NextRequest) {
    const userId = await verifyAuth(req);
    
    try {
        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) {
            throw new ApiError(404, 'User not found');
        }

        const request = {
            user: {
                client_user_id: userId,
            },
            client_name: 'SlashSubs',
            products: [Products.Transactions],
            country_codes: [CountryCode.Us, CountryCode.Ca],
            language: 'en',
            webhook: process.env.PLAID_WEBHOOK_URL,
        };

        const response = await plaidClient.linkTokenCreate(request);
        return NextResponse.json({ link_token: response.data.link_token });

    } catch (error) {
        console.error("Plaid link token creation failed:", error);
        throw new ApiError(500, "Failed to create Plaid link token.");
    }
}

export const POST = apiHandler(createLinkToken);
