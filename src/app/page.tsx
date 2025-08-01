"use client"

import { useState } from 'react';
import type { Subscription, UserSettings } from '@/lib/types';
import AppHeader from '@/components/app-header';
import SubscriptionCard from '@/components/subscription-card';
import AddSubscriptionSheet from '@/components/add-subscription-sheet';
import SlashInsights from '@/components/slash-insights';
import { Button } from '@/components/ui/button';
import { Plus, LayoutGrid, List } from 'lucide-react';
import SubscriptionSummary from '@/components/subscription-summary';

const initialSubscriptions: Subscription[] = [
  {
    id: '1',
    name: 'Netflix',
    cost: 15.49,
    renewalDate: new Date(new Date().setDate(new Date().getDate() + 15)),
    dateAdded: new Date('2023-01-10'),
    usage: [true, true, false, true, true, false, true],
  },
  {
    id: '2',
    name: 'Spotify',
    cost: 9.99,
    renewalDate: new Date(new Date().setDate(new Date().getDate() + 22)),
    dateAdded: new Date('2022-11-05'),
    usage: [true, true, true, true, true, true, true],
  },
  {
    id: '3',
    name: 'Adobe Creative Cloud',
    cost: 54.99,
    renewalDate: new Date(new Date().setDate(new Date().getDate() + 5)),
    dateAdded: new Date('2023-09-01'),
    usage: [true, false, false, true, false, false, false],
  },
];

export default function Home() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(initialSubscriptions);
  const [settings, setSettings] = useState<UserSettings>({ name: 'Alex', notificationsEnabled: true });
  const [isAddSheetOpen, setAddSheetOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'card' | 'summary'>('card');


  const handleAddSubscription = (subscription: Omit<Subscription, 'id' | 'dateAdded' | 'usage'>) => {
    const newSubscription: Subscription = {
      ...subscription,
      id: crypto.randomUUID(),
      dateAdded: new Date(),
      usage: Array(7).fill(false),
    };
    setSubscriptions(prev => [...prev, newSubscription].sort((a, b) => a.renewalDate.getTime() - b.renewalDate.getTime()));
    setAddSheetOpen(false);
  };
  
  const handleUpdateSubscription = (subscription: Subscription) => {
    setSubscriptions(prev => prev.map(s => s.id === subscription.id ? subscription : s).sort((a, b) => a.renewalDate.getTime() - b.renewalDate.getTime()));
    setEditingSubscription(undefined);
    setAddSheetOpen(false);
  };

  const openAddSheet = () => {
    setEditingSubscription(undefined);
    setAddSheetOpen(true);
  }

  const openEditSheet = (subscription: Subscription) => {
    setEditingSubscription(subscription);
    setAddSheetOpen(true);
  };

  const deleteSubscription = (id: string) => {
    setSubscriptions(prev => prev.filter(sub => sub.id !== id));
  };

  const updateSubscriptionUsage = (id: string, usageIndex: number, value: boolean) => {
    setSubscriptions(prev =>
      prev.map(sub => {
        if (sub.id === id) {
          const newUsage = [...sub.usage];
          newUsage[usageIndex] = value;
          return { ...sub, usage: newUsage };
        }
        return sub;
      })
    );
  };
  
  const totalMonthlyCost = subscriptions.reduce((total, sub) => total + sub.cost, 0);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <AppHeader settings={settings} setSettings={setSettings} />
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-headline font-bold">Subscription Dashboard</h1>
              <p className="text-muted-foreground">Total Monthly Cost: ${totalMonthlyCost.toFixed(2)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setViewMode('card')} className={viewMode === 'card' ? 'bg-primary text-primary-foreground' : ''}>
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => setViewMode('summary')} className={viewMode === 'summary' ? 'bg-primary text-primary-foreground' : ''}>
                <List className="h-4 w-4" />
              </Button>
              <Button onClick={openAddSheet}>
                <Plus className="mr-2 h-4 w-4" /> Add Subscription
              </Button>
            </div>
          </div>
          
          {viewMode === 'card' ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mb-8">
              {subscriptions.length > 0 ? (
                subscriptions.map(sub => (
                  <SubscriptionCard 
                    key={sub.id} 
                    subscription={sub}
                    onEdit={() => openEditSheet(sub)}
                    onDelete={deleteSubscription} 
                    onUpdateUsage={updateSubscriptionUsage}
                  />
                ))
              ) : (
                <div className="col-span-full text-center py-12 bg-card rounded-lg">
                  <p className="text-muted-foreground text-lg font-medium">No subscriptions yet.</p>
                  <p className="text-muted-foreground mt-1">Click "Add Subscription" to get started!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="mb-8">
              <SubscriptionSummary 
                subscriptions={subscriptions}
                onEdit={openEditSheet}
                onDelete={deleteSubscription}
              />
            </div>
          )}


          <SlashInsights subscriptions={subscriptions} />
        </div>
      </main>
      <AddSubscriptionSheet 
        key={editingSubscription?.id ?? 'add'}
        open={isAddSheetOpen} 
        onOpenChange={setAddSheetOpen}
        onSave={editingSubscription ? handleUpdateSubscription : handleAddSubscription}
        subscription={editingSubscription}
      />
    </div>
  );
}
