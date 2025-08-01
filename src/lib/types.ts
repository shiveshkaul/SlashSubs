export type Subscription = {
  id: string;
  userId: string;
  name: string;
  cost: number;
  renewalDate: Date;
  dateAdded: Date;
  usage: boolean[]; // For last 7 days tracking
};

export type UserSettings = {
  name: string;
  notificationsEnabled: boolean;
};
