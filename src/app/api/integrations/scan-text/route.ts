import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiHandler, verifyAuth, validateBody, ApiError } from '@/lib/api-utils';
import { scanSubscriptions, ScanSubscriptionsInput } from '@/ai/flows/scan-subscriptions';

const scanSchema = z.object({
  textContent: z.string().min(10, "Text content is too short."),
  scanContext: z.string().nullable(),
});

async function scanTextForSubscriptions(req: NextRequest) {
  await verifyAuth(req);
  const { textContent, scanContext } = await validateBody(req, scanSchema);
  
  const aiInput: ScanSubscriptionsInput = {
    textContent,
    scanContext,
  };

  try {
    const result = await scanSubscriptions(aiInput);
    return NextResponse.json(result);
  } catch (error) {
    console.error("AI text scanning failed: ", error);
    throw new ApiError(500, "Failed to scan text for subscriptions.");
  }
}

export const POST = apiHandler(scanTextForSubscriptions);
