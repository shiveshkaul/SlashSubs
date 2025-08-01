
"use client"

import React, { useState, useCallback, useEffect } from 'react';
import { usePlaidLink, PlaidLinkOptions, PlaidLinkOnSuccess } from 'react-plaid-link';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';

interface PlaidLinkProps {
  onPlaidSuccess: () => void;
}

const PlaidLink: React.FC<PlaidLinkProps> = ({ onPlaidSuccess }) => {
  const [user] = useAuthState(auth);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const { toast } = useToast();

  const getLinkToken = useCallback(async () => {
    try {
      const authToken = await user?.getIdToken();
      if (!authToken) throw new Error("User not authenticated");

      const response = await fetch('/api/integrations/plaid/create-link-token', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${authToken}`
        }
      });
      if (!response.ok) {
        throw new Error('Failed to create link token');
      }
      const data = await response.json();
      setLinkToken(data.link_token);
    } catch (error) {
      console.error("Error fetching Plaid link token:", error);
      toast({
        variant: 'destructive',
        title: 'Plaid Error',
        description: 'Could not initialize Plaid link.',
      });
    }
  }, [user, toast]);
  
  useEffect(() => {
    if (user) {
      getLinkToken();
    }
  }, [user, getLinkToken]);

  const onSuccess = useCallback<PlaidLinkOnSuccess>(async (public_token, metadata) => {
    try {
        const authToken = await user?.getIdToken();
        if (!authToken) throw new Error("User not authenticated");

      await fetch('/api/integrations/plaid/exchange-public-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ public_token }),
      });
      toast({
        title: 'Plaid Account Linked!',
        description: 'We will now scan for your subscriptions.',
      });
      onPlaidSuccess(); // Callback to refresh settings or other data
    } catch (error) {
      console.error("Error exchanging Plaid public token:", error);
      toast({
        variant: 'destructive',
        title: 'Plaid Error',
        description: 'Failed to link your account.',
      });
    }
  }, [user, toast, onPlaidSuccess]);

  const config: PlaidLinkOptions = {
    token: linkToken,
    onSuccess,
  };

  const { open, ready, loading } = usePlaidLink(config);

  if (!linkToken) {
    return <Button disabled><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...</Button>;
  }

  return (
    <Button onClick={() => open()} disabled={!ready || loading}>
      Connect Bank
    </Button>
  );
};

export default PlaidLink;

