import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { apiHandler, verifyAuth, ApiError } from '@/lib/api-utils';
import { generateSavingInsights, GenerateSavingInsightsInput } from '@/ai/flows/generate-saving-insights';

const db = admin.firestore();

async function getInsights(req: NextRequest) {
    const userId = await verifyAuth(req);
    
    const subsSnapshot = await db.collection('subscriptions')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get();

    if (subsSnapshot.empty) {
        return NextResponse.json({
            totalSpend: 0,
            categories: {},
            forecast: 0,
            suggestions: [],
        });
    }
        
    const totalSpend = subsSnapshot.docs.reduce((acc, doc) => acc + doc.data().cost, 0);
    
    const categories = subsSnapshot.docs.reduce((acc, doc) => {
        const cat = doc.data().category;
        acc[cat] = (acc[cat] || 0) + doc.data().cost;
        return acc;
    }, {} as Record<string, number>);

    // Use AI to generate suggestions if there are subscriptions
    const userDoc = await db.collection('users').doc(userId).get();
    const userFinancialResources = userDoc.data()?.financialResources || "I want to save money.";

    const aiInput: GenerateSavingInsightsInput = {
        subscriptions: subsSnapshot.docs.map(doc => {
            const sub = doc.data();
            return {
                name: sub.name,
                cost: sub.cost,
                renewalDate: (sub.renewalDate.toDate() as Date).toISOString().split('T')[0]
            };
        }),
        financialResources: userFinancialResources
    };

    const aiResult = await generateSavingInsights(aiInput);
    const suggestions = aiResult.insights.split('\n').filter(s => s.trim().length > 0);

    const insights = {
      totalSpend,
      categories,
      forecast: totalSpend * 12, // Dummy forecast, replace with mathjs later
      suggestions,
    };

    return NextResponse.json(insights);
}

export const GET = apiHandler(getInsights);
