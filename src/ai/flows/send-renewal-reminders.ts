'use server';

/**
 * @fileOverview A flow that sends renewal reminders for subscriptions.
 *
 * - sendRenewalReminders - A function that checks for upcoming renewals and sends reminders.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, Timestamp, doc, getDoc } from 'firebase/firestore';
import { Subscription } from '@/lib/types';

// This tool simulates sending an email. In a real application, you would
// integrate an email service like SendGrid, Mailgun, etc.
const sendEmailTool = ai.defineTool(
  {
    name: 'sendEmailTool',
    description: 'Sends an email notification to a user.',
    inputSchema: z.object({
      to: z.string().describe('The email address of the recipient.'),
      subject: z.string().describe('The subject of the email.'),
      body: z.string().describe('The body of the email.'),
    }),
    outputSchema: z.object({
      success: z.boolean(),
    }),
  },
  async (input) => {
    console.log('/////////// EMAIL SIMULATION ///////////');
    console.log(`To: ${input.to}`);
    console.log(`Subject: ${input.subject}`);
    console.log(`Body: ${input.body}`);
    console.log('////////////////////////////////////////');
    // In a real implementation, this would return true/false based on the email service's response.
    return { success: true };
  }
);


const prompt = ai.definePrompt({
    name: 'renewalReminderPrompt',
    input: {
      schema: z.object({
        userName: z.string(),
        subscriptionName: z.string(),
        daysUntilRenewal: z.number(),
        renewalDate: z.string(),
        cost: z.number()
      }),
    },
    prompt: `Generate an email body for a subscription renewal reminder.
    The user's name is {{userName}}.
    The subscription is {{subscriptionName}}.
    It renews in {{daysUntilRenewal}} days on {{renewalDate}}.
    The cost is {{cost}}.
    Keep it friendly and concise.`,
  });


export const sendRenewalRemindersFlow = ai.defineFlow(
  {
    name: 'sendRenewalRemindersFlow',
    outputSchema: z.object({
      remindersSent: z.number(),
      errors: z.array(z.string()),
    }),
    tools: [sendEmailTool],
  },
  async () => {
    let remindersSent = 0;
    const errors: string[] = [];

    try {
      const today = new Date();
      const sevenDaysFromNow = new Date(new Date().setDate(today.getDate() + 7));
      
      const q = query(
        collection(db, 'subscriptions'),
        where('renewalDate', '<=', Timestamp.fromDate(sevenDaysFromNow)),
        where('renewalDate', '>=', Timestamp.fromDate(new Date()))
      );

      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        console.log("No subscriptions renewing within 7 days.");
        return { remindersSent: 0, errors: [] };
      }

      for (const subDoc of querySnapshot.docs) {
        const sub = subDoc.data() as Subscription;
        
        // Fetch user to check notification settings
        const userDocRef = doc(db, 'users', sub.userId);
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists() || !userDoc.data()?.notificationsEnabled) {
            console.log(`Skipping notification for ${sub.name} for user ${sub.userId} (notifications disabled).`);
            continue;
        }
        
        const userData = userDoc.data();
        const renewalDate = (sub.renewalDate as unknown as Timestamp).toDate();
        const daysUntilRenewal = Math.ceil((renewalDate.getTime() - new Date().getTime()) / (1000 * 3600 * 24));
        
        try {
            const {output: emailBody} = await prompt({
                userName: userData.displayName || 'there',
                subscriptionName: sub.name,
                daysUntilRenewal,
                renewalDate: renewalDate.toLocaleDateString(),
                cost: sub.cost
            });

            if(emailBody && userData.email){
                const emailResult = await sendEmailTool({
                    to: userData.email,
                    subject: `Subscription Renewal Reminder: ${sub.name}`,
                    body: emailBody,
                });
    
                if (emailResult.success) {
                    remindersSent++;
                } else {
                    errors.push(`Failed to send email for ${sub.name}.`);
                }
            } else {
                 errors.push(`Could not generate email body or user email missing for ${sub.name}.`);
            }
        } catch(e) {
            console.error(`Error processing subscription ${sub.name}`, e);
            errors.push(`Error processing subscription ${sub.name}`);
        }
      }

      return { remindersSent, errors };

    } catch (error) {
      console.error('Error fetching subscriptions for reminders:', error);
      return {
        remindersSent: 0,
        errors: ['Failed to fetch subscriptions from the database.'],
      };
    }
  }
);


// To make this run automatically, you would need to set up a scheduler (like a cron job)
// to call this flow periodically. For example:
/*
import { run } from 'genkit';

// This would be run by your scheduler (e.g., every day at 9 AM)
run(sendRenewalRemindersFlow)
  .then(({ remindersSent, errors }) => {
    console.log(`Sent ${remindersSent} reminders.`);
    if (errors.length > 0) {
      console.error('Errors:', errors);
    }
  });
*/

export async function sendRenewalReminders() {
    return await sendRenewalRemindersFlow();
}
