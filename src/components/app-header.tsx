"use client"

import { useState } from 'react';
import type { UserSettings } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';
import SettingsSheet from './settings-sheet';

interface AppHeaderProps {
  settings: UserSettings;
  setSettings: React.Dispatch<React.SetStateAction<UserSettings>>;
}

export default function AppHeader({ settings, setSettings }: AppHeaderProps) {
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
              <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6 text-primary"
              >
                  <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                  <path d="m15.5 8.5-7 7" />
                  <path d="m8.5 8.5 7 7" />
              </svg>
            <h1 className="text-xl font-bold font-headline">SlashSubs</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground hidden sm:block">Welcome, {settings.name}</span>
            <Button variant="ghost" size="icon" onClick={() => setSettingsOpen(true)}>
              <Settings className="h-5 w-5" />
              <span className="sr-only">Settings</span>
            </Button>
          </div>
        </div>
      </header>
      <SettingsSheet 
        open={isSettingsOpen} 
        onOpenChange={setSettingsOpen}
        settings={settings}
        setSettings={setSettings}
      />
    </>
  );
}
