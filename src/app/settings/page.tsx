"use client"

import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import AppHeader from '@/components/app-header';
import { Loader2, Sparkles, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";


interface UserDBSettings {
  notificationsEnabled?: boolean;
}

export default function SettingsPage() {
  const [user, loading, error] = useAuthState(auth);
  const router = useRouter();
  const [settings, setSettings] = useState<UserDBSettings>({});
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    const fetchSettings = async () => {
      if (user) {
        const settingsDocRef = doc(db, 'users', user.uid);
        const settingsDoc = await getDoc(settingsDocRef);
        if (settingsDoc.exists()) {
          setSettings(settingsDoc.data() as UserDBSettings);
        }
      }
    };
    fetchSettings();
  }, [user]);

  const handleNotificationsChange = (checked: boolean) => {
    setSettings(prev => ({ ...prev, notificationsEnabled: checked }));
  };

  const handleSave = async () => {
      if (!user) return;
      setIsSaving(true);
      try {
        const settingsDocRef = doc(db, 'users', user.uid);
        await setDoc(settingsDocRef, {
            ...settings
        }, { merge: true });

        toast({
            title: "Settings Saved",
            description: "Your new settings have been saved successfully.",
            variant: "default",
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
            <p className="text-muted-foreground">Manage your notification preferences.</p>
          </div>
          
          <Card>
            <CardHeader>
                <CardTitle>Notifications</CardTitle>
                <CardDescription>Choose how you want to be notified.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                    <Label htmlFor="notifications" className="text-base">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                        Receive reminders about upcoming renewals.
                    </p>
                    </div>
                    <Switch
                    id="notifications"
                    checked={settings.notificationsEnabled ?? false}
                    onCheckedChange={handleNotificationsChange}
                    />
                </div>
            </CardContent>
            <CardFooter className="border-t px-6 py-4">
                <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : "Save Changes"}
                </Button>
            </CardFooter>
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
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Automatic subscription scanning</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Detailed spending analysis</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> More notification options</li>
                    <li className="flex items-center"><Check className="h-4 w-4 mr-2 text-accent" /> Priority support</li>
                </ul>
            </CardContent>
             <CardFooter>
                 <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90">Upgrade to Premium</Button>
             </CardFooter>
          </Card>

        </div>
      </main>
    </div>
  );
}
