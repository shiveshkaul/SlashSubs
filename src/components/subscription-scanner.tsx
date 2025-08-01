"use client"

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScanLine, Loader2, Sparkles, AlertCircle, Check, Banknote } from 'lucide-react';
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
    setModalOpen(true);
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
            <Button onClick={handleScanText} disabled={isLoading || !textContent.trim()}>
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
        <CardDescription>Use AI to automatically detect subscriptions from your emails or linked bank accounts.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button onClick={() => handleScanPlaid()} variant="outline" className="h-12 text-lg border-2">
                <Banknote className="mr-2 h-5 w-5"/> Scan Bank Transactions
            </Button>
            <Button onClick={() => openTextScanModal('all')} variant="outline" className="h-12 text-lg border-2">
                <Sparkles className="mr-2 h-5 w-5"/> Scan Pasted Text
            </Button>
        </div>
      </CardContent>
    </Card>

    <Dialog open={isModalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
            {isLoading 
                ? <div className="flex flex-col items-center justify-center p-12 space-y-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Scanning for subscriptions...</p>
                  </div>
                : foundSubs.length > 0 
                    ? renderFoundSubscriptions() 
                    : renderScanPrompt()
            }
        </DialogContent>
    </Dialog>
    </>
  );
}
