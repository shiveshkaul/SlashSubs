"use client"

import type { UserSettings } from '@/lib/types';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

interface SettingsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
}

export default function SettingsSheet({ open, onOpenChange, settings, setSettings }: SettingsSheetProps) {
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSettings(prev => ({ ...prev, name: e.target.value }));
  };

  const handleNotificationsChange = (checked: boolean) => {
    setSettings(prev => ({ ...prev, notificationsEnabled: checked }));
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="font-headline">Settings</SheetTitle>
          <SheetDescription>Manage your profile and notification preferences.</SheetDescription>
        </SheetHeader>
        <div className="py-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Profile Name</Label>
            <Input id="name" value={settings.name} onChange={handleNameChange} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="notifications" className="text-base">Email Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive reminders about upcoming renewals.
              </p>
            </div>
            <Switch
              id="notifications"
              checked={settings.notificationsEnabled}
              onCheckedChange={handleNotificationsChange}
            />
          </div>
          <Separator />
           <div className="space-y-4 rounded-lg border border-accent/50 p-4 bg-accent/10">
              <div className="space-y-1">
                <h4 className="font-semibold text-accent font-headline">Go Premium</h4>
                <p className="text-sm text-muted-foreground">
                  Unlock advanced features like automatic subscription scanning and detailed spending analysis.
                </p>
              </div>
              <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90">Upgrade to Premium</Button>
            </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
