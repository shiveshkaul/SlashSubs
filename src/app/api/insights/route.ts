
import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, ApiError, validateBody } from '@/lib/api-utils';
import { generateSavingInsights, GenerateSavingInsightsInput } from '@/ai/flows/generate-saving-insights';
import { z } from 'zod';

const db = admin.firestore();

const insightsSchema = z.object({
  financialResources: z.string().min(1, "Financial resources description is required."),
});

async function postInsights(req: NextRequest) {
    const userId = await verifyAuth(req);
    const { financialResources } = await validateBody(req, insightsSchema);
    
    const subsSnapshot = await db.collection('subscriptions')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get();

    if (subsSnapshot.empty) {
        throw new ApiError(400, "No active subscriptions found to generate insights.");
    }

    const aiInput: GenerateSavingInsightsInput = {
        subscriptions: subsSnapshot.docs.map(doc => {
            const sub = doc.data();
            // Ensure renewalDate is a Firestore Timestamp and convert it
            const renewalDate = sub.renewalDate.toDate ? sub.renewalDate.toDate() : new Date(sub.renewalDate);
            return {
                name: sub.name,
                cost: sub.cost,
                renewalDate: renewalDate.toISOString().split('T')[0]
            };
        }),
        financialResources: financialResources
    };

    try {
        const aiResult = await generateSavingInsights(aiInput);
        const suggestions = aiResult.insights.split('\n').filter(s => s.trim().length > 0);
        return NextResponse.json({ suggestions });
    } catch (error) {
        console.error("AI Insight generation failed: ", error);
        throw new ApiError(500, "Failed to generate AI insights.");
    }
}

export const POST = apiHandler(postInsights);
