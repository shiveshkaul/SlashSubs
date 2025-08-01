'use server';

/**
 * @fileOverview A flow that scans text content to find and extract subscription details.
 *
 * - scanSubscriptions - A function that scans text for subscriptions.
 * - ScanSubscriptionsInput - The input type for the scanSubscriptions function.
 * - ScanSubscriptionsOutput - The return type for the scanSubscriptions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { SubscriptionCategory } from '@/lib/types';

const ScanSubscriptionsInputSchema = z.object({
  textContent: z.string().describe('The text content to scan for subscriptions, like an email or bank statement.'),
  scanContext: z.string().nullable().describe("A hint about a specific service to look for, e.g., 'Netflix' or 'all' for a general scan."),
});
export type ScanSubscriptionsInput = z.infer<typeof ScanSubscriptionsInputSchema>;

const SubscriptionSchema = z.object({
    name: z.string().describe("The name of the subscription service."),
    cost: z.number().describe("The cost of the subscription per billing cycle."),
    renewalDate: z.string().describe("The renewal date of the subscription in YYYY-MM-DD format."),
    category: z.enum(['streaming', 'music', 'saas', 'other']).describe("The category of the subscription."),
});

const ScanSubscriptionsOutputSchema = z.object({
  subscriptions: z.array(SubscriptionSchema).describe('A list of subscriptions found in the text.'),
});
export type ScanSubscriptionsOutput = z.infer<typeof ScanSubscriptionsOutputSchema>;

export async function scanSubscriptions(input: ScanSubscriptionsInput): Promise<ScanSubscriptionsOutput> {
  return scanSubscriptionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'scanSubscriptionsPrompt',
  input: {schema: ScanSubscriptionsInputSchema},
  output: {schema: ScanSubscriptionsOutputSchema},
  prompt: `You are an expert financial assistant. Your task is to scan the following text content and extract any subscription services mentioned. 

For each subscription you find, please extract the following details:
- The name of the service.
- The recurring cost.
- The next renewal date.
- The category ('streaming', 'music', 'saas', 'other').

If a renewal date is not explicitly mentioned, calculate the next likely renewal date based on the information provided (e.g., if it says "billed monthly" and the document date is Jan 15, the next renewal is Feb 15). Assume today's date is ${new Date().toLocaleDateString('en-CA')}. Format all dates as YYYY-MM-DD.

{{#if scanContext}}
{{#if (eq scanContext 'all')}}
You are scanning for ALL possible subscriptions. Be thorough.
{{else}}
The user is specifically looking for '{{scanContext}}'. Please prioritize finding this subscription. A typical cost for {{scanContext}} is around $9.99-$22.99. Use this as a hint.
{{/if}}
{{/if}}


Here is the text to analyze:
---
{{{textContent}}}
---
`,
});


const scanSubscriptionsFlow = ai.defineFlow(
  {
    name: 'scanSubscriptionsFlow',
    inputSchema: ScanSubscriptionsInputSchema,
    outputSchema: ScanSubscriptionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
