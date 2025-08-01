export type SubscriptionCategory = 'streaming' | 'music' | 'saas' | 'other';
export type SubscriptionStatus = 'active' | 'pending' | 'cancelled';
export type DetectedVia = 'manual' | 'plaid' | 'email' | 'other';

export type Subscription = {
  id: string;
  userId: string;
  name: string;
  cost: number;
  renewalDate: Date; // Stored as Timestamp in Firestore
  dateAdded: Date; // Stored as Timestamp in Firestore
  category: SubscriptionCategory;
  status: SubscriptionStatus;
  notes?: string;
  usage: boolean[]; // For last 7 days tracking
  detectedVia: DetectedVia;
};

export type UserPreferences = {
    gmailConsent?: boolean;
    gmailToken?: string; // Encrypted
    outlookConsent?: boolean;
    outlookToken?: string; // Encrypted
    plaidConsent?: boolean;
    plaidAccessToken?: string; // Encrypted
    calendarConsent?: boolean;
    calendarToken?: string; // Encrypted
    notifications?: {
        email?: boolean;
        sms?: boolean;
    }
}

export type User = {
    uid: string;
    email: string;
    displayName?: string;
    photoURL?: string;
    premium: boolean;
    level: number;
    referralCode: string;
    prefs: UserPreferences;
    deviceToken?: string; // For push notifications
    phone?: string;
    createdAt: Date; // Stored as Timestamp in Firestore
}

export type Alert = {
    id: string;
    subId: string;
    userId: string; // Denormalized for easier rule checks
    type: 'renewal' | 'price' | 'budget';
    message: string;
    timestamp: Date; // Stored as Timestamp in Firestore
    read: boolean;
}
