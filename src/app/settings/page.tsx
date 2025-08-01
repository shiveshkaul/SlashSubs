"use client"

import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import AppHeader from '@/components/app-header';
import { Loader2, Sparkles, Check, Link, Banknote, Mail } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import type { UserPreferences } from '@/lib/types';
import PlaidLink from '@/components/plaid-link';
import { Separator } from '@/components/ui/separator';

export default function SettingsPage() {
  const [user, loading, error] = useAuthState(auth);
  const router = useRouter();
  const [prefs, setPrefs] = useState<UserPreferences>({});
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const fetchSettings = async () => {
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        setPrefs(userDoc.data()?.prefs || {});
      }
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
    if(user) {
        fetchSettings();
    }
  }, [user, loading, router]);


  const handlePrefChange = async (key: keyof UserPreferences, value: boolean) => {
    if (!user) return;
    const newPrefs = { ...prefs, [key]: value };
    setPrefs(newPrefs);
    
    // Immediately save the change
    try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { prefs: newPrefs }, { merge: true });
    } catch (error) {
        console.error("Error saving preference: ", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not save your preference.",
        });
        // Revert UI on error
        setPrefs(prefs);
    }
  };


  const handleSave = async () => {
      if (!user) return;
      setIsSaving(true);
      try {
        const userDocRef = doc(db, 'users', user.uid);
        await setDoc(userDocRef, { prefs }, { merge: true });

        toast({
            title: "Settings Saved",
            description: "Your new settings have been saved successfully.",
        });

      } catch (error) {
        console.error("Error saving settings: ", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not save your settings.",
          });
      } finally {
        setIsSaving(false);
      }
  }

  if (loading || !user) {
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
        <div className="max-w-2xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-headline font-bold">Settings</h1>
            <p className="text-muted-foreground">Manage your notification and integration preferences.</p>
          </div>
          
          <Card>
            <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>Choose how you want to be notified.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                    <label htmlFor="notifications" className="text-base font-medium">Email Notifications</label>
                    <p className="text-sm text-muted-foreground">
                        Receive reminders about upcoming renewals.
                    </p>
                    </div>
                    <Switch
                    id="notifications"
                    checked={prefs.notificationsEnabled ?? false}
                    onCheckedChange={(checked) => handlePrefChange('notificationsEnabled', checked)}
                    />
                </div>
            </CardContent>
          </Card>
          
          <Card>
             <CardHeader>
                <CardTitle>Integrations</CardTitle>
                <CardDescription>Connect your accounts to automatically detect subscriptions. Your credentials are never stored by SlashSubs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-4">
                        <Banknote className="h-6 w-6 text-primary" />
                        <div className="space-y-0.5">
                            <label className="text-base font-medium">Financial Accounts</label>
                            <p className="text-sm text-muted-foreground">
                                Scan bank transactions with Plaid.
                            </p>
                        </div>
                    </div>
                    <PlaidLink onPlaidSuccess={fetchSettings} />
                </div>
                 <div className="flex items-center justify-between rounded-lg border p-4 opacity-50 cursor-not-allowed">
                    <div className="flex items-center gap-4">
                        <Mail className="h-6 w-6" />
                        <div className="space-y-0.5">
                            <label className="text-base font-medium">Email Accounts</label>
                            <p className="text-sm text-muted-foreground">
                                Scan emails for receipts and renewals. (Coming soon)
                            </p>
                        </div>
                    </div>
                    <Button disabled variant="secondary">Connect Gmail</Button>
                </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-card to-secondary/30 border-accent/50">
            <CardHeader>
                <CardTitle className="font-headline text-2xl flex items-center gap-3">
                    <Sparkles className="h-6 w-6 text-accent" />
                    Go Premium
                </CardTitle>
                <CardDescription>
                  Unlock advanced features and get the most out of SlashSubs.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Automatic subscription scanning from bank accounts</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Automatic subscription scanning from emails</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Detailed spending analysis and forecasts</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> AI-powered saving recommendations</li>
                </ul>
            </CardContent>
             <CardFooter>
                 <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90">Upgrade to Premium</Button>
             </CardFooter>
          </Card>

           <div className="flex justify-start">
            <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : "Save All Changes"}
            </Button>
           </div>
        </div>
      </main>
    </div>
  );
}
