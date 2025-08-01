"use client"

import { useState } from 'react';
import type { Subscription } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';

interface SlashInsightsProps {
  subscriptions: Subscription[];
}

export default function SlashInsights({ subscriptions }: SlashInsightsProps) {
  const [user] = useAuthState(auth);
  const [financialResources, setFinancialResources] = useState('');
  const [insights, setInsights] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerateInsights = async () => {
    if (subscriptions.length === 0) {
        toast({
          variant: "destructive",
          title: "No Subscriptions",
          description: "Please add at least one subscription to generate insights.",
        })
        return;
    }

    setIsLoading(true);
    setInsights([]);
    try {
        const token = await user?.getIdToken();
        if (!token) throw new Error("Authentication required");

        const response = await fetch('/api/insights', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ financialResources }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to generate insights.");
        }
        
        const result = await response.json();
        setInsights(result.suggestions);

    } catch (error) {
      console.error(error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        variant: "destructive",
        title: "Error",
        description: `Failed to generate insights. ${errorMessage}`,
      })
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-gradient-to-br from-card to-secondary/50">
      <CardHeader>
        <CardTitle className="font-headline text-2xl flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-accent" />
            Personalized Slash Insights
        </CardTitle>
        <CardDescription>Let our AI analyze your subscriptions and financial goals to find savings opportunities.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Textarea
            placeholder="Describe your financial resources and goals (e.g., 'I'm a student trying to save for a trip. My monthly income is around $500 from a part-time job.')"
            value={financialResources}
            onChange={(e) => setFinancialResources(e.target.value)}
            rows={4}
          />
        </div>
        <Button onClick={handleGenerateInsights} disabled={isLoading || !financialResources.trim()}>
          {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/> Generating...</> : 'Generate Insights'}
        </Button>

        {isLoading && (
            <div className="space-y-3 pt-4">
                <div className="h-4 bg-muted rounded w-3/4 animate-pulse"></div>
                <div className="h-4 bg-muted rounded w-1/2 animate-pulse"></div>
                <div className="h-4 bg-muted rounded w-5/6 animate-pulse"></div>
            </div>
        )}

        {insights.length > 0 && (
          <Alert variant="default" className="border-accent/50 bg-transparent">
            <Sparkles className="h-4 w-4 !text-accent" />
            <AlertTitle className="text-accent font-headline">Your Insights</AlertTitle>
            <AlertDescription className="whitespace-pre-wrap text-foreground/90">
              <ul className="list-disc pl-5 space-y-2">
                {insights.map((insight, index) => (
                    <li key={index}>{insight}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
