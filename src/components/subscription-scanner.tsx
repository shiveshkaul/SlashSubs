"use client"

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScanLine, Loader2, Sparkles, AlertCircle, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import type { SubscriptionCategory } from '@/lib/types';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';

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

  const handleScan = async () => {
    if (!textContent.trim()) {
        toast({
          variant: "destructive",
          title: "No Content",
          description: "Please paste some text to scan for subscriptions.",
        })
        return;
    }

    setIsLoading(true);
    setFoundSubs([]); // Clear previous results before new scan
    try {
      const token = await user?.getIdToken();
      if (!token) throw new Error("Authentication required");

      const response = await fetch('/api/integrations/scan-text', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ textContent, scanContext }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to scan text.");
      }
      
      const result = await response.json();

      if (result.subscriptions && result.subscriptions.length > 0) {
        setFoundSubs(result.subscriptions);
        // Pre-check all found subscriptions
        setCheckedSubs(result.subscriptions.reduce((acc:any, _:any, index:number) => ({...acc, [index]: true }), {}));
      } else {
        toast({
            title: "No Subscriptions Found",
            description: "We couldn't find any subscription details in the text you provided."
        });
        // Close modal if nothing is found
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
    } finally {
      setIsLoading(false);
    }
  };

  const openScanModal = (context: string | null) => {
    setScanContext(context);
    setFoundSubs([]);
    setTextContent('');
    setCheckedSubs({});
    setModalOpen(true);
  }

  const handleConfirmAdd = () => {
    const subsToAdd = foundSubs.filter((_, index) => checkedSubs[index]);
    if (subsToAdd.length > 0) {
      onSubscriptionsFound(subsToAdd);
      toast({
          title: "Subscriptions Added!",
          description: `We added ${subsToAdd.length} new subscription(s) to your dashboard.`
      });
    }
    setModalOpen(false);
    setFoundSubs([]);
    setCheckedSubs({});
    setTextContent('');
  }

  const handleCheckboxChange = (index: number) => {
    setCheckedSubs(prev => ({ ...prev, [index]: !prev[index] }));
  }

  const renderFoundSubscriptions = () => (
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
  )

  const renderScanPrompt = () => (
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
            <Button onClick={handleScan} disabled={isLoading || !textContent.trim()}>
                {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Scanning...</> : <><ScanLine className="mr-2 h-4 w-4" /> Scan Content</>}
            </Button>
        </DialogFooter>
    </div>
  )

  return (
    <>
    <Card className="bg-card/50">
      <CardHeader>
        <CardTitle className="font-headline text-2xl flex items-center gap-3">
            <ScanLine className="h-6 w-6 text-primary" />
            Detect Subscriptions
        </CardTitle>
        <CardDescription>Use AI to automatically detect subscriptions from your emails or by pasting text.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button onClick={() => openScanModal('Netflix')} className="h-12 text-lg font-bold" style={{backgroundColor: '#E50914', color: 'white'}}>Detect Netflix</Button>
            <Button onClick={() => openScanModal('Spotify')} className="h-12 text-lg font-bold" style={{backgroundColor: '#1DB954', color: 'white'}}>Detect Spotify</Button>
            <Button onClick={() => openScanModal('all')} variant="outline" className="h-12 text-lg border-2">
                <Sparkles className="mr-2 h-5 w-5"/> Auto-Detect All
            </Button>
        </div>
        <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Plaid & Gmail Integration Coming Soon!</AlertTitle>
            <AlertDescription>
                Soon, you'll be able to link your bank and email accounts for fully automatic detection. For now, you can paste text to scan.
            </AlertDescription>
        </Alert>
      </CardContent>
    </Card>

    <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
            {isLoading 
                ? <div className="flex items-center justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                : foundSubs.length > 0 
                    ? renderFoundSubscriptions() 
                    : renderScanPrompt()
            }
        </DialogContent>
    </Dialog>
    </>
  );
}
