"use client"

import { useState, useEffect, useCallback } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/navigation';
import type { Subscription } from '@/lib/types';
import AppHeader from '@/components/app-header';
import SubscriptionCard from '@/components/subscription-card';
import AddSubscriptionSheet from '@/components/add-subscription-sheet';
import SlashInsights from '@/components/slash-insights';
import SubscriptionScanner from '@/components/subscription-scanner';
import { Button } from '@/components/ui/button';
import { Plus, LayoutGrid, List, Loader2 } from 'lucide-react';
import SubscriptionSummary from '@/components/subscription-summary';
import { auth } from '@/lib/firebase';
import { useToast } from "@/hooks/use-toast";


export default function Home() {
  const [user, authLoading, authError] = useAuthState(auth);
  const router = useRouter();

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isAddSheetOpen, setAddSheetOpen] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<Subscription | undefined>(undefined);
  const [viewMode, setViewMode] = useState<'card' | 'summary'>('card');
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const getAuthToken = useCallback(async (forceRefresh = false) => {
    if (!user) return null;
    try {
      return await user.getIdToken(forceRefresh);
    } catch (error) {
      console.error("Error getting auth token:", error);
      // This could happen if the user's session is invalidated, e.g., password change.
      // Redirecting to login seems like a safe fallback.
      router.push('/login');
      return null;
    }
  }, [user, router]);

  const fetchSubscriptions = useCallback(async () => {
    setIsLoading(true);
    const token = await getAuthToken();
    if (!token) {
        // If there's no token, we don't need to continue.
        // The useEffect hook will handle redirection if the user is not logged in.
        setIsLoading(false);
        return;
    };
    
    try {
        const response = await fetch('/api/subs', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to fetch subscriptions');
        }
        const data = await response.json();
        setSubscriptions(data.map((sub: any) => ({
            ...sub,
            renewalDate: sub.renewalDate ? new Date(sub.renewalDate) : new Date(),
            dateAdded: sub.dateAdded ? new Date(sub.dateAdded) : new Date(),
        })));
    } catch (error) {
      console.error("Error fetching subscriptions: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch subscriptions.",
      });
    } finally {
        setIsLoading(false);
    }
  }, [getAuthToken, toast]);

  useEffect(() => {
    if (authLoading) {
      // Still waiting for auth state
      return;
    }
    if (!user) {
      router.push('/login');
    } else {
      fetchSubscriptions();
    }
  }, [user, authLoading, router, fetchSubscriptions]);


  const handleAddSubscription = async (subscription: Omit<Subscription, 'id' | 'dateAdded' | 'usage' | 'userId' | 'status' | 'detectedVia'>) => {
    const token = await getAuthToken();
    if (!token) return;
    
    try {
      const response = await fetch('/api/subs', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(subscription)
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to add subscription');
      }
      
      toast({ title: "Success", description: "Subscription added." });
      setAddSheetOpen(false);
      fetchSubscriptions(); // Refetch to get the latest list with the new sub
    } catch (error) {
      console.error("Error adding document: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Could not add subscription.",
      });
    }
  };
  
  const handleUpdateSubscription = async (subscription: Subscription) => {
    const token = await getAuthToken();
    if (!token) return;
    try {
      const { id, ...subData } = subscription;
      const response = await fetch(`/api/subs/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(subData)
      });
       if (!response.ok) throw new Error('Failed to update subscription');
      
      toast({ title: "Success", description: "Subscription updated." });
      setEditingSubscription(undefined);
      setAddSheetOpen(false);
      fetchSubscriptions();
    } catch (error) {
      console.error("Error updating document: ", error);
       toast({
        variant: "destructive",
        title: "Error",
        description: "Could not update subscription.",
      });
    }
  };

  const openAddSheet = (sub?: Partial<Subscription>) => {
    setEditingSubscription(sub && sub.id ? sub as Subscription : undefined);
    setAddSheetOpen(true);
  }

  const openEditSheet = (subscription: Subscription) => {
    setEditingSubscription(subscription);
    setAddSheetOpen(true);
  };

  const deleteSubscription = async (id: string) => {
    const token = await getAuthToken();
    if (!token) return;
    try {
      const response = await fetch(`/api/subs/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to delete');
      toast({ title: "Success", description: "Subscription deleted." });
      fetchSubscriptions();
    } catch (error) {
      console.error("Error deleting document: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not delete subscription.",
      });
    }
  };

  const updateSubscriptionUsage = async (id: string, usageIndex: number, value: boolean) => {
    const sub = subscriptions.find(s => s.id === id);
    if (sub) {
      const newUsage = [...sub.usage];
      newUsage[usageIndex] = value;
      try {
        const token = await getAuthToken();
        if (!token) return;

        await fetch(`/api/subs/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ usage: newUsage })
        });
        // Optimistically update UI
        setSubscriptions(subs => subs.map(s => s.id === id ? {...s, usage: newUsage} : s));
      } catch (error) {
        console.error("Error updating usage: ", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not update usage.",
        });
        // Revert optimistic update on error
        fetchSubscriptions();
      }
    }
  };
  
  const totalMonthlyCost = subscriptions.reduce((total, sub) => sub.status === 'active' ? total + sub.cost : total, 0);
  
  if (authLoading || (!user && !authError)) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <AppHeader user={user} />
      <main className="flex-1 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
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
              <Button onClick={() => openAddSheet()}>
                <Plus className="mr-2 h-4 w-4" /> Add Subscription
              </Button>
            </div>
          </div>

          <div className="mb-8">
            <SubscriptionScanner onSubscriptionsFound={(subs) => {
                subs.forEach(sub => {
                  const subData = {
                    name: sub.name,
                    cost: sub.cost,
                    // The date comes as YYYY-MM-DD string, so we need to adjust for timezone to avoid off-by-one day errors.
                    renewalDate: new Date(sub.renewalDate.replace(/-/g, '/')),
                    category: sub.category,
                  };
                  handleAddSubscription(subData);
                });
            }} />
          </div>
          
          {isLoading ? (
            <div className="text-center py-12">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground mt-4">Loading subscriptions...</p>
            </div>
          ) : viewMode === 'card' ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mb-8">
              {subscriptions.length > 0 ? (
                subscriptions.filter(s => s.status === 'active').map(sub => (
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
                  <p className="text-muted-foreground mt-1">Click "Add Subscription" or "Detect Subscriptions" to get started!</p>
                </div>
              )}
            </div>
          ) : (
            <div className="mb-8">
              <SubscriptionSummary 
                subscriptions={subscriptions.filter(s => s.status === 'active')}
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
