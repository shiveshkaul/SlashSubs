// This is a placeholder for the insights API route.
// A full implementation would involve more complex data aggregation,
// historical data analysis, and calls to Genkit AI flows for suggestions.

import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { verifyAuth, handleError } from '@/lib/api-utils';

const db = admin.firestore();

export async function GET(req: NextRequest) {
  try {
    const userId = await verifyAuth(req);
    
    const subsSnapshot = await db.collection('subscriptions')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get();
        
    const totalSpend = subsSnapshot.docs.reduce((acc, doc) => acc + doc.data().cost, 0);
    
    const categories = subsSnapshot.docs.reduce((acc, doc) => {
        const cat = doc.data().category;
        acc[cat] = (acc[cat] || 0) + doc.data().cost;
        return acc;
    }, {} as Record<string, number>);

    // Placeholder for AI suggestions
    const suggestions = [
        "You could save $10/month by switching to an annual plan for Netflix.",
        "Consider pausing your Spotify subscription if you're not using it daily."
    ];

    const insights = {
      totalSpend,
      categories,
      forecast: totalSpend * 12, // Dummy forecast
      suggestions,
    };

    return NextResponse.json(insights);
  } catch (error) {
    return handleError(error);
  }
}
