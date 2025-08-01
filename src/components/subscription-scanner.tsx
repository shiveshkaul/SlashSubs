"use client"

import { useState } from 'react';
import { scanSubscriptions } from '@/ai/flows/scan-subscriptions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScanLine, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface FoundSubscription {
    name: string;
    cost: number;
    renewalDate: string;
}

interface SubscriptionScannerProps {
  onSubscriptionsFound: (subscriptions: FoundSubscription[]) => void;
}

export default function SubscriptionScanner({ onSubscriptionsFound }: SubscriptionScannerProps) {
  const [textContent, setTextContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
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
    try {
      const result = await scanSubscriptions({ textContent });
      if (result.subscriptions && result.subscriptions.length > 0) {
        onSubscriptionsFound(result.subscriptions);
        toast({
            title: "Subscriptions Found!",
            description: `We found ${result.subscriptions.length} new subscription(s). They have been added to your dashboard.`
        });
        setTextContent('');
      } else {
        toast({
            title: "No Subscriptions Found",
            description: "We couldn't find any subscription details in the text you provided."
        })
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to scan for subscriptions. Please try again later.",
      })
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-card/50 border-dashed border-2">
      <CardHeader>
        <CardTitle className="font-headline text-2xl flex items-center gap-3">
            <ScanLine className="h-6 w-6 text-primary" />
            Auto-Scan Subscriptions
        </CardTitle>
        <CardDescription>Paste content from your email or bank statements, and our AI will find and add your subscriptions for you.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Textarea
            placeholder="Paste your content here..."
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            rows={6}
          />
        </div>
        <Button onClick={handleScan} disabled={isLoading}>
          {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Scanning...</> : <><ScanLine className="mr-2 h-4 w-4" /> Scan for Subscriptions</>}
        </Button>
      </CardContent>
    </Card>
  );
}
