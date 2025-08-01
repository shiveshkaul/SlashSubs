'use server';

/**
 * @fileOverview A flow that sends renewal reminders for subscriptions and creates alerts.
 *
 * - sendRenewalReminders - A function that checks for upcoming renewals, creates alerts, and sends reminders.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, Timestamp, doc, getDoc, addDoc } from 'firebase/firestore';
import type { Subscription, User } from '@/lib/types';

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
      alertsCreated: z.number(),
      remindersSent: z.number(),
      errors: z.array(z.string()),
    }),
    tools: [sendEmailTool],
  },
  async () => {
    let remindersSent = 0;
    let alertsCreated = 0;
    const errors: string[] = [];

    try {
      const today = new Date();
      const sevenDaysFromNow = new Date(new Date().setDate(today.getDate() + 7));
      
      const q = query(
        collection(db, 'subscriptions'),
        where('renewalDate', '<=', Timestamp.fromDate(sevenDaysFromNow)),
        where('renewalDate', '>=', Timestamp.fromDate(today))
      );

      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        console.log("No subscriptions renewing within 7 days.");
        return { alertsCreated: 0, remindersSent: 0, errors: [] };
      }

      for (const subDoc of querySnapshot.docs) {
        const sub = { id: subDoc.id, ...subDoc.data() } as Subscription;
        
        const userDocRef = doc(db, 'users', sub.userId);
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
            console.log(`User ${sub.userId} not found.`);
            continue;
        }

        const userData = userDoc.data() as User;
        const renewalDate = (sub.renewalDate as unknown as Timestamp).toDate();
        const daysUntilRenewal = Math.ceil((renewalDate.getTime() - new Date().getTime()) / (1000 * 3600 * 24));
        const alertMessage = `Your subscription for ${sub.name} will renew for $${sub.cost.toFixed(2)} in ${daysUntilRenewal} days.`;

        // 1. Create an alert in Firestore
        try {
          const alertExistsQuery = query(
            collection(db, 'alerts'),
            where('subId', '==', sub.id),
            where('message', '==', alertMessage)
          );
          const existingAlerts = await getDocs(alertExistsQuery);

          if(existingAlerts.empty){
            await addDoc(collection(db, 'alerts'), {
              subId: sub.id,
              userId: sub.userId,
              type: 'renewal',
              message: alertMessage,
              timestamp: Timestamp.now(),
              read: false,
            });
            alertsCreated++;
          }
        } catch(e) {
          console.error(`Error creating alert for ${sub.name}`, e);
          errors.push(`Error creating alert for ${sub.name}`);
        }

        // 2. Send email notification if enabled
        if (!userData.prefs?.notificationsEnabled) {
            console.log(`Skipping notification for ${sub.name} for user ${sub.userId} (notifications disabled).`);
            continue;
        }
        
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
            console.error(`Error processing email for subscription ${sub.name}`, e);
            errors.push(`Error processing email for subscription ${sub.name}`);
        }
      }

      return { alertsCreated, remindersSent, errors };

    } catch (error) {
      console.error('Error fetching subscriptions for reminders:', error);
      return {
        alertsCreated: 0,
        remindersSent: 0,
        errors: ['Failed to fetch subscriptions from the database.'],
      };
    }
  }
);

export async function sendRenewalReminders() {
    return await sendRenewalRemindersFlow();
}
