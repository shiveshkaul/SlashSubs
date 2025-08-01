import { config } from 'dotenv';
config();

import '@/ai/flows/generate-saving-insights.ts';
import '@/ai/flows/send-renewal-reminders.ts';
import '@/ai/flows/scan-subscriptions.ts';
