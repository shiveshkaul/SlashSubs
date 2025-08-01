'use server';

/**
 * @fileOverview A flow that generates personalized savings insights based on user subscriptions and financial resources.
 *
 * - generateSavingInsights - A function that generates savings insights.
 * - GenerateSavingInsightsInput - The input type for the generateSavingInsights function.
 * - GenerateSavingInsightsOutput - The return type for the generateSavingInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSavingInsightsInputSchema = z.object({
  subscriptions: z
    .array(
      z.object({
        name: z.string().describe('The name of the subscription service.'),
        renewalDate: z.string().describe('The renewal date of the subscription.'),
        cost: z.number().describe('The cost of the subscription per billing cycle.'),
      })
    )
    .describe('A list of the user subscriptions.'),
  financialResources: z
    .string()
    .describe('A description of the user current financial resources and goals.'),
});
export type GenerateSavingInsightsInput = z.infer<typeof GenerateSavingInsightsInputSchema>;

const GenerateSavingInsightsOutputSchema = z.object({
  insights: z.string().describe('Personalized insights and recommendations on how to save money.'),
});
export type GenerateSavingInsightsOutput = z.infer<typeof GenerateSavingInsightsOutputSchema>;

export async function generateSavingInsights(input: GenerateSavingInsightsInput): Promise<GenerateSavingInsightsOutput> {
  return generateSavingInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSavingInsightsPrompt',
  input: {schema: GenerateSavingInsightsInputSchema},
  output: {schema: GenerateSavingInsightsOutputSchema},
  prompt: `You are a personal finance advisor. Given the user's subscriptions and financial resources, provide personalized insights and recommendations on how the user can save money.

Subscriptions:
{{#each subscriptions}}
- Name: {{this.name}}, Renewal Date: {{this.renewalDate}}, Cost: {{this.cost}}
{{/each}}

Financial Resources: {{{financialResources}}}`,
});

const generateSavingInsightsFlow = ai.defineFlow(
  {
    name: 'generateSavingInsightsFlow',
    inputSchema: GenerateSavingInsightsInputSchema,
    outputSchema: GenerateSavingInsightsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
