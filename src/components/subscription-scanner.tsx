
"use client"

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScanLine, Loader2, Sparkles, AlertCircle, Check, CreditCard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import type { SubscriptionCategory } from '@/lib/types';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import Image from 'next/image';

const subscriptionProviders = [
    { name: 'Netflix', logo: 'https://logo.clearbit.com/netflix.com?size=128' },
    { name: 'YouTube Premium', logo: 'https://logo.clearbit.com/youtube.com?size=128' },
    { name: 'Disney+', logo: 'https://logo.clearbit.com/disneyplus.com?size=128' },
    { name: 'Hulu', logo: 'https://logo.clearbit.com/hulu.com?size=128' },
    { name: 'Amazon Prime Video', logo: 'https://logo.clearbit.com/amazon.com?size=128' },
    { name: 'HBO Max', logo: 'https://logo.clearbit.com/max.com?size=128' },
    { name: 'Paramount+', logo: 'https://logo.clearbit.com/paramountplus.com?size=128' },
    { name: 'Apple TV+', logo: 'https://logo.clearbit.com/apple.com?size=128' },
    { name: 'Peacock', logo: 'https://logo.clearbit.com/peacock.com?size=128' },
    { name: 'Crunchyroll', logo: 'https://logo.clearbit.com/crunchyroll.com?size=128' },
    { name: 'BritBox', logo: 'https://logo.clearbit.com/britbox.com?size=128' },
    { name: 'Acorn TV', logo: 'https://logo.clearbit.com/acorn.tv?size=128' },
    { name: 'Starz', logo: 'https://logo.clearbit.com/starz.com?size=128' },
    { name: 'Showtime', logo: 'https://logo.clearbit.com/showtime.com?size=128' },
    { name: 'Discovery+', logo: 'https://logo.clearbit.com/discoveryplus.com?size=128' },
    { name: 'ESPN+', logo: 'https://logo.clearbit.com/espn.com?size=128' },
    { name: 'Vudu', logo: 'https://logo.clearbit.com/vudu.com?size=128' },
    { name: 'Tubi', logo: 'https://logo.clearbit.com/tubi.tv?size=128' },
    { name: 'Pluto TV', logo: 'https://logo.clearbit.com/pluto.tv?size=128' },
    { name: 'Sling TV', logo: 'https://logo.clearbit.com/sling.com?size=128' },
    { name: 'FuboTV', logo: 'https://logo.clearbit.com/fubo.tv?size=128' },
    { name: 'Spotify', logo: 'https://logo.clearbit.com/spotify.com?size=128' },
    { name: 'Apple Music', logo: 'https://logo.clearbit.com/apple.com?size=128' },
    { name: 'Amazon Music Unlimited', logo: 'https://logo.clearbit.com/amazon.com?size=128' },
    { name: 'Tidal', logo: 'https://logo.clearbit.com/tidal.com?size=128' },
    { name: 'Deezer', logo: 'https://logo.clearbit.com/deezer.com?size=128' },
    { name: 'Pandora Premium', logo: 'https://logo.clearbit.com/pandora.com?size=128' },
    { name: 'SoundCloud Go', logo: 'https://logo.clearbit.com/soundcloud.com?size=128' },
    { name: 'Bandcamp Subscriptions', logo: 'https://logo.clearbit.com/bandcamp.com?size=128' },
    { name: 'Audiomack Premium', logo: 'https://logo.clearbit.com/audiomack.com?size=128' },
    { name: 'Microsoft 365', logo: 'https://logo.clearbit.com/microsoft.com?size=128' },
    { name: 'Adobe Creative Cloud', logo: 'https://logo.clearbit.com/adobe.com?size=128' },
    { name: 'Google Workspace', logo: 'https://logo.clearbit.com/google.com?size=128' },
    { name: 'Dropbox', logo: 'https://logo.clearbit.com/dropbox.com?size=128' },
    { name: 'Slack', logo: 'https://logo.clearbit.com/slack.com?size=128' },
    { name: 'Zoom Pro', logo: 'https://logo.clearbit.com/zoom.us?size=128' },
    { name: 'Canva Pro', logo: 'https://logo.clearbit.com/canva.com?size=128' },
    { name: 'NordVPN', logo: 'https://logo.clearbit.com/nordvpn.com?size=128' },
    { name: 'Dashlane Premium', logo: 'https://logo.clearbit.com/dashlane.com?size=128' },
    { name: 'LastPass Premium', logo: 'https://logo.clearbit.com/lastpass.com?size=128' },
    { name: '1Password', logo: 'https://logo.clearbit.com/1password.com?size=128' },
    { name: 'Evernote Premium', logo: 'https://logo.clearbit.com/evernote.com?size=128' },
    { name: 'Notion AI', logo: 'https://logo.clearbit.com/notion.so?size=128' },
    { name: 'Trello Gold', logo: 'https://logo.clearbit.com/trello.com?size=128' },
    { name: 'Asana Premium', logo: 'https://logo.clearbit.com/asana.com?size=128' },
    { name: 'MasterClass', logo: 'https://logo.clearbit.com/masterclass.com?size=128' },
    { name: 'Coursera Plus', logo: 'https://logo.clearbit.com/coursera.org?size=128' },
    { name: 'Udemy Business', logo: 'https://logo.clearbit.com/udemy.com?size=128' },
    { name: 'Skillshare', logo: 'https://logo.clearbit.com/skillshare.com?size=128' },
    { name: 'Khan Academy Premium', logo: 'https://logo.clearbit.com/khanacademy.org?size=128' },
    { name: 'Duolingo Plus', logo: 'https://logo.clearbit.com/duolingo.com?size=128' },
    { name: 'Rosetta Stone', logo: 'https://logo.clearbit.com/rosettastone.com?size=128' },
    { name: 'Babbel', logo: 'https://logo.clearbit.com/babbel.com?size=128' },
    { name: 'Xbox Game Pass', logo: 'https://logo.clearbit.com/xbox.com?size=128' },
    { name: 'PlayStation Plus', logo: 'https://logo.clearbit.com/playstation.com?size=128' },
    { name: 'Nintendo Switch Online', logo: 'https://logo.clearbit.com/nintendo.com?size=128' },
    { name: 'Twitch Turbo', logo: 'https://logo.clearbit.com/twitch.tv?size=128' },
    { name: 'Steam Subscription Services', logo: 'https://logo.clearbit.com/steampowered.com?size=128' },
    { name: 'Epic Games Store Pass', logo: 'https://logo.clearbit.com/epicgames.com?size=128' },
    { name: 'Humble Choice', logo: 'https://logo.clearbit.com/humblebundle.com?size=128' },
    { name: 'Amazon Prime', logo: 'https://logo.clearbit.com/amazon.com?size=128' },
    { name: 'Walmart+', logo: 'https://logo.clearbit.com/walmart.com?size=128' },
    { name: 'Instacart Express', logo: 'https://logo.clearbit.com/instacart.com?size=128' },
    { name: 'DoorDash DashPass', logo: 'https://logo.clearbit.com/doordash.com?size=128' },
    { name: 'Uber One', logo: 'https://logo.clearbit.com/uber.com?size=128' },
    { name: 'Postmates Unlimited', logo: 'https://logo.clearbit.com/postmates.com?size=128' },
    { name: 'Peloton', logo: 'https://logo.clearbit.com/onepeloton.com?size=128' },
    { name: 'ClassPass', logo: 'https://logo.clearbit.com/classpass.com?size=128' },
    { name: 'Fitbit Premium', logo: 'https://logo.clearbit.com/fitbit.com?size=128' },
    { name: 'MyFitnessPal Premium', logo: 'https://logo.clearbit.com/myfitnesspal.com?size=128' },
    { name: 'Headspace', logo: 'https://logo.clearbit.com/headspace.com?size=128' },
    { name: 'Calm', logo: 'https://logo.clearbit.com/calm.com?size=128' },
    { name: 'The New York Times', logo: 'https://logo.clearbit.com/nytimes.com?size=128' },
    { name: 'The Washington Post', logo: 'https://logo.clearbit.com/washingtonpost.com?size=128' },
    { name: 'The Guardian', logo: 'https://logo.clearbit.com/theguardian.com?size=128' },
    { name: 'Readly', logo: 'https://logo.clearbit.com/readly.com?size=128' },
    { name: 'Kindle Unlimited', logo: 'https://logo.clearbit.com/amazon.com?size=128' },
    { name: 'Audible', logo: 'https://logo.clearbit.com/audible.com?size=128' },
    { name: 'Scribd', logo: 'https://logo.clearbit.com/scribd.com?size=128' },
    { name: 'Norton 360', logo: 'https://logo.clearbit.com/norton.com?size=128' },
    { name: 'McAfee Total Protection', logo: 'https://logo.clearbit.com/mcafee.com?size=128' },
    { name: 'Bitdefender', logo: 'https://logo.clearbit.com/bitdefender.com?size=128' },
    { name: 'Kaspersky Internet Security', logo: 'https://logo.clearbit.com/kaspersky.com?size=128' },
    { name: 'LinkedIn Premium', logo: 'https://logo.clearbit.com/linkedin.com?size=128' },
    { name: 'ChatGPT Plus', logo: 'https://logo.clearbit.com/openai.com?size=128' },
    { name: 'GitHub Pro', logo: 'https://logo.clearbit.com/github.com?size=128' },
    { name: 'Patreon', logo: 'https://logo.clearbit.com/patreon.com?size=128' },
    { name: 'OnlyFans', logo: 'https://logo.clearbit.com/onlyfans.com?size=128' },
    { name: 'Medium Membership', logo: 'https://logo.clearbit.com/medium.com?size=128' },
    { name: 'Strava Summit', logo: 'https://logo.clearbit.com/strava.com?size=128' },
    { name: 'Goodreads Choice', logo: 'https://logo.clearbit.com/goodreads.com?size=128' },
    { name: 'Shudder', logo: 'https://logo.clearbit.com/shudder.com?size=128' },
    { name: 'Mubi', logo: 'https://logo.clearbit.com/mubi.com?size=128' },
    { name: 'CuriosityStream', logo: 'https://logo.clearbit.com/curiositystream.com?size=128' },
    { name: 'Plex Pass', logo: 'https://logo.clearbit.com/plex.tv?size=128' },
    { name: 'VyprVPN', logo: 'https://logo.clearbit.com/vyprvpn.com?size=128' },
    { name: 'Surfshark', logo: 'https://logo.clearbit.com/surfshark.com?size=128' },
    { name: 'ExpressVPN', logo: 'https://logo.clearbit.com/expressvpn.com?size=128' },
    { name: 'PureVPN', logo: 'https://logo.clearbit.com/purevpn.com?size=128' },
    { name: 'CyberGhost VPN', logo: 'https://logo.clearbit.com/cyberghostvpn.com?size=128' },
    { name: 'Hotspot Shield', logo: 'https://logo.clearbit.com/hotspotshield.com?size=128' },
    { name: 'Private Internet Access', logo: 'https://logo.clearbit.com/privateinternetaccess.com?size=128' },
    { name: 'ProtonVPN', logo: 'https://logo.clearbit.com/protonvpn.com?size=128' },
    { name: 'ZenMate VPN', logo: 'https://logo.clearbit.com/zenmate.com?size=128' },
    { name: 'IPVanish', logo: 'https://logo.clearbit.com/ipvanish.com?size=128' },
    { name: 'Windscribe', logo: 'https://logo.clearbit.com/windscribe.com?size=128' },
    { name: 'Hide.me VPN', logo: 'https://logo.clearbit.com/hide.me?size=128' },
    { name: 'Trust.Zone', logo: 'https://logo.clearbit.com/trust.zone?size=128' },
    { name: 'IVPN', logo: 'https://logo.clearbit.com/ivpn.net?size=128' },
    { name: 'Mullvad VPN', logo: 'https://logo.clearbit.com/mullvad.net?size=128' },
    { name: 'OVPN', logo: 'https://logo.clearbit.com/ovpn.com?size=128' },
    { name: 'Perfect Privacy', logo: 'https://logo.clearbit.com/perfect-privacy.com?size=128' },
    { name: 'VPN Unlimited', logo: 'https://logo.clearbit.com/vpnunlimited.com?size=128' },
    { name: 'Zenefits', logo: 'https://logo.clearbit.com/zenefits.com?size=128' },
    { name: 'Foundersuite', logo: 'https://logo.clearbit.com/foundersuite.com?size=128' },
    { name: 'Hunt A Killer', logo: 'https://logo.clearbit.com/huntakiller.com?size=128' },
    { name: 'Ipsy Glam Bag', logo: 'https://logo.clearbit.com/ipsy.com?size=128' },
    { name: 'FabFitFun', logo: 'https://logo.clearbit.com/fabfitfun.com?size=128' },
    { name: 'CrateJoy', logo: 'https://logo.clearbit.com/cratejoy.com?size=128' },
    { name: 'Loot Crate', logo: 'https://logo.clearbit.com/lootcrate.com?size=128' },
    { name: 'Sephora Play!', logo: 'https://logo.clearbit.com/sephora.com?size=128' },
    { name: 'Stitch Fix', logo: 'https://logo.clearbit.com/stitchfix.com?size=128' },
    { name: 'HelloFresh', logo: 'https://logo.clearbit.com/hellofresh.com?size=128' },
    { name: 'Blue Apron', logo: 'https://logo.clearbit.com/blueapron.com?size=128' },
    { name: 'Dollar Shave Club', logo: 'https://logo.clearbit.com/dollarshaveclub.com?size=128' },
    { name: 'Birchbox', logo: 'https://logo.clearbit.com/birchbox.com?size=128' },
    { name: 'BarkBox', logo: 'https://logo.clearbit.com/barkbox.com?size=128' },
    { name: 'Book of the Month', logo: 'https://logo.clearbit.com/bookofthemonth.com?size=128' },
    { name: 'Rachio', logo: 'https://logo.clearbit.com/rachio.com?size=128' },
    { name: 'Ring Protect', logo: 'https://logo.clearbit.com/ring.com?size=128' },
    { name: 'SimpliSafe', logo: 'https://logo.clearbit.com/simplisafe.com?size=128' },
    { name: 'Wyze', logo: 'https://logo.clearbit.com/wyze.com?size=128' },
    { name: 'Arlo Smart', logo: 'https://logo.clearbit.com/arlo.com?size=128' },
    { name: 'Nest Aware', logo: 'https://logo.clearbit.com/nest.com?size=128' },
    { name: 'Blink Subscription', logo: 'https://logo.clearbit.com/blinkforhome.com?size=128' },
    { name: 'Eufy Security', logo: 'https://logo.clearbit.com/eufy.com?size=128' },
    { name: 'Abode', logo: 'https://logo.clearbit.com/goabode.com?size=128' },
    { name: 'Vivint', logo: 'https://logo.clearbit.com/vivint.com?size=128' },
    { name: 'Frontpoint', logo: 'https://logo.clearbit.com/frontpoint.com?size=128' },
    { name: 'ADT Pulse', logo: 'https://logo.clearbit.com/adt.com?size=128' },
    { name: 'Xfinity Home', logo: 'https://logo.clearbit.com/xfinity.com?size=128' },
    { name: 'Trend Micro', logo: 'https://logo.clearbit.com/trendmicro.com?size=128' },
    { name: 'Webroot', logo: 'https://logo.clearbit.com/webroot.com?size=128' },
    { name: 'Avast Premium', logo: 'https://logo.clearbit.com/avast.com?size=128' },
    { name: 'Avira Prime', logo: 'https://logo.clearbit.com/avira.com?size=128' },
    { name: 'Sophos Home', logo: 'https://logo.clearbit.com/sophos.com?size=128' },
    { name: 'F-Secure', logo: 'https://logo.clearbit.com/f-secure.com?size=128' },
    { name: 'BullGuard', logo: 'https://logo.clearbit.com/bullguard.com?size=128' },
    { name: 'G Data', logo: 'https://logo.clearbit.com/gdata-software.com?size=128' },
    { name: 'Emsisoft', logo: 'https://logo.clearbit.com/emsisoft.com?size=128' },
    { name: 'VIPRE', logo: 'https://logo.clearbit.com/vipre.com?size=128' },
    { name: 'TotalAV', logo: 'https://logo.clearbit.com/totalav.com?size=128' },
    { name: 'Malwarebytes Premium', logo: 'https://logo.clearbit.com/malwarebytes.com?size=128' },
    { name: 'Comodo Internet Security', logo: 'https://logo.clearbit.com/comodo.com?size=128' },
    { name: 'ZoneAlarm', logo: 'https://logo.clearbit.com/zonealarm.com?size=128' },
];


interface FoundSubscription {
    name: string;
    cost: number;
    renewalDate: string;
    category: SubscriptionCategory;
}

interface SubscriptionScannerProps {
  onSubscriptionsFound: (subscriptions: FoundSubscription[]) => void;
}

export default function SubscriptionScanner({ onSubscriptionsFound }: SubscriptionScannerProps) {
  const [user] = useAuthState(auth);
  const [textContent, setTextContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [scanContext, setScanContext] = useState<string | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [foundSubs, setFoundSubs] = useState<FoundSubscription[]>([]);
  const [checkedSubs, setCheckedSubs] = useState<Record<string, boolean>>({});

  const { toast } = useToast();

  const handleScanText = async () => {
    if (!textContent.trim()) {
        toast({
          variant: "destructive",
          title: "No Content",
          description: "Please paste some text to scan for subscriptions.",
        })
        return;
    }
    await handleScan('/api/integrations/scan-text', { textContent, scanContext });
  };
  
  const handleScanPlaid = async () => {
    await handleScan('/api/integrations/scan-plaid', {});
  };

  const handleScan = async (endpoint: string, body: object) => {
    setIsLoading(true);
    setFoundSubs([]);
    setCheckedSubs({});
    // Ensure modal is open for scanning process
    if (!isModalOpen) setModalOpen(true);

     try {
      const token = await user?.getIdToken();
      if (!token) throw new Error("Authentication required");

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to scan.`);
      }
      
      const result = await response.json();

      if (result.subscriptions && result.subscriptions.length > 0) {
        setFoundSubs(result.subscriptions);
        setCheckedSubs(result.subscriptions.reduce((acc:any, _:any, index:number) => ({...acc, [index]: true }), {}));
      } else {
        toast({
            title: "No New Subscriptions Found",
            description: "We didn't find any new subscriptions from the source."
        });
        setModalOpen(false);
      }
    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to scan for subscriptions. ${errorMessage}`,
      })
      setModalOpen(false); // Close modal on error
    } finally {
      setIsLoading(false);
    }
  }


  const openTextScanModal = (context: string | null) => {
    setScanContext(context);
    setFoundSubs([]);
    setTextContent('');
    setCheckedSubs({});
    setModalOpen(true);
  }

  const handleConfirmAdd = async () => {
    const subsToAdd = foundSubs.filter((_, index) => checkedSubs[index]);
    if (subsToAdd.length > 0) {
      
      const token = await user?.getIdToken();
      if(!token) return;

      try {
        const response = await fetch('/api/subs/batch', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(subsToAdd),
        });

        if(!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to add subscriptions');
        }
        
        onSubscriptionsFound(subsToAdd);
        toast({
            title: "Subscriptions Added!",
            description: `We added ${subsToAdd.length} new subscription(s) to your dashboard.`
        });

      } catch (error) {
        console.error("Error adding subscriptions in batch", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
          variant: "destructive",
          title: "Error",
          description: `Failed to add subscriptions. ${errorMessage}`,
        })
      }


    }
    setModalOpen(false);
    setFoundSubs([]);
    setCheckedSubs({});
    setTextContent('');
  }

  const handleCheckboxChange = (index: number) => {
    setCheckedSubs(prev => ({ ...prev, [index]: !prev[index] }));
  }

  return (
    <>
    <Card className="bg-card/50">
      <CardHeader>
        <DialogTitle className="font-headline text-2xl flex items-center gap-3">
            <ScanLine className="h-6 w-6 text-primary" />
            Detect Subscriptions
        </DialogTitle>
        <CardDescription>Select a service to scan for, or connect your financial accounts for a full scan.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ScrollArea className="w-full">
            <div className="flex space-x-4 pb-4">
                <div
                    onClick={() => handleScanPlaid()}
                    className="flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer hover:bg-muted transition-colors flex-shrink-0 w-28 h-28 border"
                >
                    <CreditCard className="h-8 w-8 mb-2"/>
                    <span className="text-xs font-semibold text-center whitespace-normal">Scan Bank</span>
                </div>
                {subscriptionProviders.map(provider => (
                     <div key={provider.name} onClick={() => openTextScanModal(provider.name)} className="flex flex-col items-center justify-center p-2 rounded-lg cursor-pointer hover:bg-muted transition-colors flex-shrink-0 w-28 text-center space-y-2">
                        <Image src={provider.logo} alt={provider.name} width={48} height={48} className="rounded-md" />
                        <span className="text-xs font-semibold whitespace-normal leading-tight">{provider.name}</span>
                    </div>
                ))}
            </div>
            <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardContent>
    </Card>

    <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-muted-foreground">Scanning for subscriptions...</p>
              </div>
            ) : foundSubs.length > 0 ? (
              <div className="space-y-4">
                <DialogHeader>
                  <DialogTitle className="font-headline flex items-center gap-2"><Sparkles className="h-5 w-5 text-accent"/> Subscriptions Found</DialogTitle>
                  <DialogDescription>
                      Review the subscriptions we found. Uncheck any you don't want to add.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 max-h-60 overflow-y-auto p-1">
                  {foundSubs.map((sub, index) => (
                    <div key={index} className="flex items-center space-x-4 p-3 rounded-md border bg-muted/50">
                      <Checkbox id={`sub-${index}`} checked={checkedSubs[index] ?? false} onCheckedChange={() => handleCheckboxChange(index)} />
                      <Label htmlFor={`sub-${index}`} className="flex-1 cursor-pointer">
                        <p className="font-semibold">{sub.name}</p>
                        <p className="text-sm text-muted-foreground">${sub.cost.toFixed(2)} / month &middot; Renews on {sub.renewalDate}</p>
                      </Label>
                    </div>
                  ))}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
                  <Button onClick={handleConfirmAdd} className="bg-primary text-primary-foreground" disabled={Object.values(checkedSubs).filter(Boolean).length === 0}>
                     <Check className="mr-2 h-4 w-4" /> Add Selected ({Object.values(checkedSubs).filter(Boolean).length})
                  </Button>
                </DialogFooter>
              </div>
            ) : scanContext === 'plaid' ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-muted-foreground">Connecting to Plaid...</p>
              </div>
            ) : (
               <div className="space-y-4">
                  <DialogHeader>
                      <DialogTitle className="font-headline">
                          Scan for {scanContext === 'all' ? 'All Subscriptions' : `${scanContext}`}
                      </DialogTitle>
                      <DialogDescription>
                          Paste content from an email or bank statement below. Our AI will find the details.
                      </DialogDescription>
                  </DialogHeader>
                  <Textarea
                      placeholder="Paste your content here..."
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      rows={8}
                      />
                  <DialogFooter>
                      <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
                      <Button onClick={handleScanText} disabled={isLoading || !textContent.trim()}>
                          {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Scanning...</> : <><ScanLine className="mr-2 h-4 w-4" /> Scan Content</>}
                      </Button>
                  </DialogFooter>
              </div>
            )}
        </DialogContent>
    </Dialog>
    </>
  );
}
