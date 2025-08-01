"use client"

import { useEffect, useState } from "react"
import { differenceInDays, format } from "date-fns"
import { Bell, Calendar, DollarSign, Trash2, TrendingUp, MoreVertical, Pencil, ExternalLink } from "lucide-react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import type { Subscription } from "@/lib/types"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Link from "next/link"

const CANCELLATION_LINKS: Record<string, string> = {
    'netflix': 'https://www.netflix.com/cancelplan',
    'youtube premium': 'https://www.youtube.com/paid_memberships?ytsession=Ab216d2ff93f44399d8d6a7e8e7c1c5a',
    'disney+': 'https://www.disneyplus.com/account',
    'hulu': 'https://help.hulu.com/s/article/manage-subscription',
    'amazon prime video': 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G34E863Y75DM6464',
    'hbo max': 'https://help.max.com/US-en/Answer/Detail/000001191',
    'paramount+': 'https://help.paramountplus.com/s/article/PD-How-can-I-cancel-my-Paramount-subscription',
    'apple tv+': 'https://support.apple.com/en-us/HT202039',
    'peacock': 'https://www.peacocktv.com/help/article/cancellation',
    'crunchyroll': 'https://help.crunchyroll.com/hc/en-us/articles/17937287311636-How-do-I-cancel-my-membership',
    'starz': 'https://www.starz.com/us/en/faq/4000',
    'showtime': 'https://help.showtime.com/s/article/how-do-i-cancel-my-showtime-subscription',
    'discovery+': 'https://help.discoveryplus.com/hc/en-us/articles/360057530631-How-do-I-cancel-my-discovery-subscription',
    'espn+': 'https://help.espnplus.com/espnplus_hc?id=espnplus_article_content&sys_id=a8b392d5db04a490e0fa365e9d9619a5',
    'spotify': 'https://www.spotify.com/account/subscription/cancel',
    'apple music': 'https://support.apple.com/en-us/HT202039',
    'amazon music unlimited': 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G34E863Y75DM6464',
    'tidal': 'https://support.tidal.com/hc/en-us/articles/201557091-Manage-Subscription',
    'deezer': 'https://support.deezer.com/hc/en-us/articles/115004222625-Cancel-Your-Subscription',
    'pandora premium': 'https://help.pandora.com/s/article/Cancel-Your-Subscription-1519949302631',
    'microsoft 365': 'https://account.microsoft.com/services/microsoft365/billing',
    'adobe creative cloud': 'https://account.adobe.com/plans',
    'google workspace': 'https://support.google.com/a/answer/1257646?hl=en',
    'dropbox': 'https://help.dropbox.com/billing/cancel-dropbox-subscription',
    'slack': 'https://slack.com/help/articles/214909188-Cancel-a-paid-plan',
    'zoom pro': 'https://support.zoom.us/hc/en-us/articles/203634215-Canceling-your-subscription',
    'canva pro': 'https://www.canva.com/help/cancel-canva-pro-subscription/',
    'nordvpn': 'https://support.nordvpn.com/hc/en-us/articles/19225735183377-How-to-cancel-your-auto-renewing-subscription',
    'xbox game pass': 'https://support.xbox.com/en-US/help/subscriptions-billing/manage-subscriptions/cancel-recurring-billing-or-subscription',
    'playstation plus': 'https://www.playstation.com/en-us/support/store/cancel-ps-store-subscription/',
    'amazon prime': 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G34E863Y75DM6464',
    'walmart+': 'https://www.walmart.com/help/article/walmart-plus-membership/e4c700949a2a44359be51296434493e9',
    'doordash dashpass': 'https://help.doordash.com/consumers/s/article/How-can-I-cancel-my-DashPass-subscription',
    'uber one': 'https://help.uber.com/merchants-and-restaurants/article/how-do-i-cancel-my-uber-one-membership?nodeId=26e83129-3b99-4467-9366-07f917b189d2',
    'peloton': 'https://support.onepeloton.com/s/article/115004332824-Canceling-Or-Pausing-Your-Peloton-App-Membership',
    'the new york times': 'https://help.nytimes.com/hc/en-us/articles/115014893968-How-to-cancel-a-subscription',
    'audible': 'https://help.audible.com/s/article/cancel-membership',
    'chatgpt plus': 'https://help.openai.com/en/articles/6938995-how-do-i-cancel-my-chatgpt-plus-subscription',
    'linkedin premium': 'https://www.linkedin.com/help/linkedin/answer/a134011/cancel-a-premium-subscription',
};

interface SubscriptionCardProps {
  subscription: Subscription
  onEdit: () => void;
  onDelete: (id: string) => void
  onUpdateUsage: (id: string, usageIndex: number, value: boolean) => void
}

export default function SubscriptionCard({ subscription, onEdit, onDelete, onUpdateUsage }: SubscriptionCardProps) {
  const [daysUntilRenewal, setDaysUntilRenewal] = useState(0);

  useEffect(() => {
    // Ensure renewalDate is a valid Date object before processing
    if (subscription.renewalDate && subscription.renewalDate.getTime) {
        setDaysUntilRenewal(differenceInDays(subscription.renewalDate, new Date()));
    }
  }, [subscription.renewalDate]);

  const isSoon = daysUntilRenewal <= 7 && daysUntilRenewal >= 0;

  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const cancellationLink = CANCELLATION_LINKS[subscription.name.toLowerCase()];

  return (
    <Card className="flex flex-col hover:shadow-lg hover:border-primary/50 transition-all duration-300">
      <CardHeader>
        <div className="flex justify-between items-start">
            <CardTitle className="font-headline text-lg">{subscription.name}</CardTitle>
            <div className="flex items-center gap-2">
              {isSoon && (
                  <TooltipProvider>
                  <Tooltip>
                      <TooltipTrigger>
                          <Bell className="h-5 w-5 text-primary animate-pulse" />
                      </TooltipTrigger>
                      <TooltipContent>
                      <p>Renews in {daysUntilRenewal} {daysUntilRenewal === 1 ? 'day' : 'days'}</p>
                      </TooltipContent>
                  </Tooltip>
                  </TooltipProvider>
              )}
               <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onEdit}>
                    <Pencil className="mr-2 h-4 w-4" />
                    <span>Edit</span>
                  </DropdownMenuItem>
                  {cancellationLink && (
                    <DropdownMenuItem asChild>
                      <Link href={cancellationLink} target="_blank">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        <span>Cancel</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <AlertDialog>
                      <AlertDialogTrigger asChild>
                          <button className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 w-full text-destructive hover:bg-destructive/10">
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                          </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                              <AlertDialogTitle className="font-headline">Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                  This will permanently delete your "{subscription.name}" subscription from your records.
                              </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(subscription.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                          </AlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
        </div>
        <CardDescription className="flex items-center gap-2 pt-2">
            <DollarSign className="h-4 w-4" />
            <span>${subscription.cost.toFixed(2)} / month</span>
        </CardDescription>
        <CardDescription className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>Renews on {subscription.renewalDate ? format(subscription.renewalDate, 'MMM d, yyyy') : 'N/A'}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4" /> Weekly Usage
            </h4>
            <div className="flex justify-between items-center gap-1">
            <TooltipProvider>
                {subscription.usage.map((used, index) => (
                    <Tooltip key={index}>
                    <TooltipTrigger asChild>
                        <button 
                            onClick={() => onUpdateUsage(subscription.id, index, !used)}
                            className={`h-7 w-7 rounded-md flex items-center justify-center transition-colors ${
                                used ? 'bg-primary/80 text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                            }`}
                        >
                            <span className="text-xs font-bold">{weekDays[index]}</span>
                        </button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{used ? 'Used' : 'Not used'}</p>
                    </TooltipContent>
                    </Tooltip>
                ))}
            </TooltipProvider>
            </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center">
        <p className="text-xs text-muted-foreground">Added: {subscription.dateAdded ? format(subscription.dateAdded, 'MMM yyyy') : 'N/A'}</p>
      </CardFooter>
    </Card>
  )
}
