'use server';
/**
 * @fileOverview A flow that scans Plaid transactions to find and extract subscription details.
 *
 * - scanTransactionsFromPlaid - A function that scans Plaid transactions for subscriptions.
 * - ScanPlaidInput - The input type for the scanTransactionsFromPlaid function.
 * - ScanPlaidOutput - The return type for the scanTransactionsFromPlaid function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { PlaidApi, Configuration, PlaidEnvironments, TransactionsGetRequest } from 'plaid';
import type { SubscriptionCategory } from '@/lib/types';
import { subDays, format } from 'date-fns';

const plaidClient = new PlaidApi(new Configuration({
    basePath: PlaidEnvironments[process.env.PLAID_ENV || 'sandbox'],
    baseOptions: {
        headers: {
            'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
            'PLAID-SECRET': process.env.PLAID_SECRET,
        },
    },
}));


const ScanPlaidInputSchema = z.object({
  userId: z.string(),
  accessToken: z.string().describe("The user's Plaid access token."),
});
export type ScanPlaidInput = z.infer<typeof ScanPlaidInputSchema>;

const SubscriptionSchema = z.object({
    name: z.string().describe("The name of the subscription service."),
    cost: z.number().describe("The cost of the subscription per billing cycle."),
    renewalDate: z.string().describe("The estimated next renewal date of the subscription in YYYY-MM-DD format."),
    category: z.enum(['streaming', 'music', 'saas', 'other']).describe("The category of the subscription."),
});

const ScanPlaidOutputSchema = z.object({
  subscriptions: z.array(SubscriptionSchema).describe('A list of potential subscriptions found in the transactions.'),
});
export type ScanPlaidOutput = z.infer<typeof ScanPlaidOutputSchema>;

export async function scanTransactionsFromPlaid(input: ScanPlaidInput): Promise<ScanPlaidOutput> {
  return scanPlaidFlow(input);
}


const findRecurringTransactions = (transactions: any[]) => {
    const groups: { [key: string]: any[] } = {};
    transactions.forEach(tx => {
        // Group by merchant name and amount
        const key = `${tx.merchant_name || tx.name}_${tx.amount}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(tx);
    });

    const recurring: any[] = [];
    for (const key in groups) {
        const txs = groups[key].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        if (txs.length > 1) { // Need at least 2 transactions to detect a pattern
            const intervals = [];
            for (let i = 1; i < txs.length; i++) {
                const date1 = new Date(txs[i-1].date);
                const date2 = new Date(txs[i].date);
                const diffTime = Math.abs(date2.getTime() - date1.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                intervals.push(diffDays);
            }
            
            const avgInterval = intervals.reduce((a,b) => a+b, 0) / intervals.length;

            // Check if it's roughly monthly (25-35 days) or yearly (360-370 days)
            const isMonthly = intervals.every(d => d > 25 && d < 35);
            const isYearly = intervals.every(d => d > 360 && d < 370);

            if (isMonthly || isYearly) {
                const lastTx = txs[txs.length - 1];
                const renewalDate = new Date(lastTx.date);
                renewalDate.setDate(renewalDate.getDate() + Math.round(avgInterval));
                
                recurring.push({
                    name: lastTx.merchant_name || lastTx.name,
                    cost: lastTx.amount,
                    lastDate: lastTx.date,
                    renewalDate: format(renewalDate, 'yyyy-MM-dd'),
                });
            }
        }
    }
    return recurring;
}


const prompt = ai.definePrompt({
    name: 'categorizePlaidTransactionPrompt',
    input: { schema: z.array(z.object({ name: z.string(), cost: z.number(), renewalDate: z.string() })) },
    output: { schema: ScanPlaidOutputSchema },
    prompt: `You are a financial assistant. Based on this list of recurring transactions, identify which ones are likely subscriptions and assign a category. Some transactions might be for utilities or groceries - ignore those. Only return likely subscriptions.

Transactions:
{{#each input}}
- Name: {{this.name}}, Cost: {{this.cost}}, Next Renewal: {{this.renewalDate}}
{{/each}}
`,
});


const scanPlaidFlow = ai.defineFlow(
  {
    name: 'scanPlaidFlow',
    inputSchema: ScanPlaidInputSchema,
    outputSchema: ScanPlaidOutputSchema,
  },
  async ({ accessToken }) => {
    
    const startDate = format(subDays(new Date(), 180), 'yyyy-MM-dd');
    const endDate = format(new Date(), 'yyyy-MM-dd');
    
    try {
        const request: TransactionsGetRequest = {
            access_token: accessToken,
            start_date: startDate,
            end_date: endDate,
        };
        const response = await plaidClient.transactionsGet(request);
        const transactions = response.data.transactions;
        
        const recurring = findRecurringTransactions(transactions);

        if (recurring.length === 0) {
            return { subscriptions: [] };
        }

        const { output } = await prompt(recurring);
        return output || { subscriptions: [] };

    } catch (error) {
        console.error('Error fetching or processing Plaid transactions:', error);
        return { subscriptions: [] };
    }
  }
);
