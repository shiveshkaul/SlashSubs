"use client"

import { useState, useEffect, useCallback } from "react";
import { User } from "firebase/auth";
import { Bell, Info, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { Alert } from "@/lib/types";
import { formatDistanceToNow } from "date-fns";
import { auth } from "@/lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useRouter } from "next/navigation";

interface NotificationBellProps {
    user: User;
}

export default function NotificationBell({ user: userProp }: NotificationBellProps) {
  const [user, loading, error] = useAuthState(auth);
  const router = useRouter();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const { toast } = useToast();

  const getAuthToken = useCallback(async (forceRefresh = false) => {
    if (!user) return null;
    try {
        // Force refresh the token to ensure it's not expired
        return await user.getIdToken(true);
    } catch (e) {
        console.error("Error getting auth token:", e);
        // This can happen if the session is invalidated. Redirect to login.
        router.push('/login');
        return null;
    }
  }, [user, router]);

  const fetchAlerts = useCallback(async () => {
    // Ensure we have a valid user before proceeding
    if (!user) return;
    
    const token = await getAuthToken();
    if (!token) return;

    try {
      const response = await fetch('/api/alerts', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch alerts");
      };
      const data: Alert[] = await response.json();
      setAlerts(data);
      setUnreadCount(data.filter(a => !a.read).length);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not fetch notifications.",
      });
    }
  }, [getAuthToken, toast, user]);

  useEffect(() => {
    // Only fetch alerts if we are not in a loading state and the user object is available.
    if (!loading && user) {
      fetchAlerts();
      // Optional: Set up polling to refresh alerts periodically
      const interval = setInterval(fetchAlerts, 60000); // every minute
      return () => clearInterval(interval);
    }
  }, [user, loading, fetchAlerts]);

  const handleMarkAsRead = async (alertId: string) => {
    const token = await getAuthToken();
    if (!token) return;

    try {
      const response = await fetch(`/api/alerts/${alertId}/read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Failed to mark as read");
      
      // Optimistically update the UI
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, read: true } : a));
      setUnreadCount(prev => prev > 0 ? prev - 1 : 0);

    } catch (error) {
       console.error("Error marking alert as read:", error);
       toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update notification.",
      });
    }
  }


  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <div className="p-4 border-b">
          <h4 className="font-medium text-center">Notifications</h4>
        </div>
        <div className="p-2 max-h-80 overflow-y-auto">
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <div key={alert.id} className="flex items-start p-2 rounded-lg hover:bg-muted">
                <div className={`mt-1 h-2 w-2 rounded-full ${alert.read ? 'bg-transparent' : 'bg-primary'}`}></div>
                <div className="ml-3 flex-1">
                  <p className="text-sm">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
                  </p>
                </div>
                {!alert.read && (
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleMarkAsRead(alert.id)}>
                        <Check className="h-4 w-4" />
                    </Button>
                )}
              </div>
            ))
          ) : (
            <p className="text-sm text-center text-muted-foreground p-4">No notifications yet.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
