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
import { Plus, LayoutGrid, List, Loader2, ExternalLink } from 'lucide-react';
import SubscriptionSummary from '@/components/subscription-summary';
import { db, auth } from '@/lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, query, where, orderBy, Timestamp, onSnapshot } from "firebase/firestore";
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

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const fetchSubscriptions = useCallback((userId: string) => {
    setIsLoading(true);
    const q = query(
      collection(db, "subscriptions"), 
      where("userId", "==", userId),
      orderBy("renewalDate", "asc")
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const subs: Subscription[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        subs.push({ 
          id: doc.id, 
          ...data,
          renewalDate: (data.renewalDate as Timestamp).toDate(),
          dateAdded: (data.dateAdded as Timestamp).toDate(),
        } as Subscription);
      });
      setSubscriptions(subs);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching subscriptions: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch subscriptions.",
      });
      setIsLoading(false);
    });

    return unsubscribe;
  }, [toast]);

  useEffect(() => {
    if (user) {
      const unsubscribe = fetchSubscriptions(user.uid);
      return () => unsubscribe();
    }
  }, [user, fetchSubscriptions]);


  const handleAddSubscription = async (subscription: Omit<Subscription, 'id' | 'dateAdded' | 'usage' | 'userId'>) => {
    if (!user) return;
    try {
      const newSubscription = {
        ...subscription,
        userId: user.uid,
        dateAdded: new Date(),
        usage: Array(7).fill(false),
      };
      await addDoc(collection(db, "subscriptions"), newSubscription);
      toast({ title: "Success", description: "Subscription added." });
      setAddSheetOpen(false);
    } catch (error) {
      console.error("Error adding document: ", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not add subscription.",
      });
    }
  };
  
  const handleUpdateSubscription = async (subscription: Subscription) => {
    try {
      const subDoc = doc(db, "subscriptions", subscription.id);
      const { id, ...subData } = subscription;
      await updateDoc(subDoc, subData);
      toast({ title: "Success", description: "Subscription updated." });
      setEditingSubscription(undefined);
      setAddSheetOpen(false);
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
    try {
      await deleteDoc(doc(db, "subscriptions", id));
      toast({ title: "Success", description: "Subscription deleted." });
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
        const subDoc = doc(db, "subscriptions", id);
        await updateDoc(subDoc, { usage: newUsage });
      } catch (error) {
        console.error("Error updating usage: ", error);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Could not update usage.",
        });
      }
    }
  };
  
  const totalMonthlyCost = subscriptions.reduce((total, sub) => total + sub.cost, 0);
  
  if (authLoading || !user) {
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
                    renewalDate: new Date(sub.renewalDate.replace(/-/g, '/'))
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
                  <p className="text-muted-foreground mt-1">Click "Add Subscription" or "Detect Subscriptions" to get started!</p>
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
