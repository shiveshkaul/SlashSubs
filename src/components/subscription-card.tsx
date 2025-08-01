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
    'britbox': 'https://help.britbox.com/hc/en-us/articles/360043202973-How-do-I-cancel-my-subscription',
    'acorn tv': 'https://support.acorn.tv/en/support/solutions/articles/1000293539-how-do-i-cancel-my-subscription-',
    'vudu': 'https://support.vudu.com/support/solutions/articles/19000127599-how-do-i-cancel-my-account-',
    'tubi': 'https://tubitv.com/static/support_article/tve-how-to-cancel-subscription',
    'pluto tv': 'https://support.pluto.tv/s/article/how-do-i-cancel-my-pluto-tv-subscription-or-free-trial',
    'sling tv': 'https://www.sling.com/help/en/account-questions/account-changes/pausing-or-canceling-your-subscription',
    'fubotv': 'https://support.fubo.tv/hc/en-us/articles/360011478191-How-do-I-cancel-my-Fubo-subscription',
    'soundcloud go': 'https://help.soundcloud.com/hc/en-us/articles/115003572028-How-to-cancel-a-SoundCloud-Go-subscription',
    'bandcamp subscriptions': 'https://bandcamp.com/help/subscriptions',
    'audiomack premium': 'https://audiomack.com/help/premium',
    'dashlane premium': 'https://support.dashlane.com/hc/en-us/articles/202698991-How-to-cancel-your-subscription',
    'lastpass premium': 'https://support.lastpass.com/help/cancel-your-lastpass-premium-subscription-lp010023',
    '1password': 'https://support.1password.com/manage-subscription/',
    'evernote premium': 'https://help.evernote.com/hc/en-us/articles/208314118-How-to-cancel-your-Evernote-subscription',
    'notion ai': 'https://www.notion.so/help/manage-your-plan',
    'trello gold': 'https://support.atlassian.com/trello/docs/canceling-trello-premium/',
    'asana premium': 'https://asana.com/guide/help/premium/billing',
    'masterclass': 'https://support.masterclass.com/hc/en-us/articles/360042663914-How-do-I-cancel-my-MasterClass-subscription',
    'coursera plus': 'https://www.coursera.support/s/article/360036160531-Cancel-a-subscription',
    'udemy business': 'https://support.udemy.com/hc/en-us/articles/115011674327-How-to-Cancel-Your-Udemy-Subscription',
    'skillshare': 'https://support.skillshare.com/hc/en-us/articles/204523317-Cancel-Your-Skillshare-Membership',
    'khan academy premium': 'https://support.khanacademy.org/hc/en-us/articles/360043690452-How-to-cancel-your-donation',
    'duolingo plus': 'https://support.duolingo.com/hc/en-us/articles/115004068123-How-do-I-cancel-my-Duolingo-Plus-subscription',
    'rosetta stone': 'https://support.rosettastone.com/s/article/How-do-I-cancel-my-subscription-for-automatic-renewal-or-recurring-charges?language=en_US',
    'babbel': 'https://support.babbel.com/hc/en-us/articles/360000109724-How-do-I-cancel-my-subscription',
    'nintendo switch online': 'https://en-americas-support.nintendo.com/app/answers/detail/a_id/41194/~/how-to-turn-off-auto-renewal-for-a-nintendo-switch-online-membership',
    'twitch turbo': 'https://help.twitch.tv/s/article/twitch-turbo',
    'steam subscription services': 'https://help.steampowered.com/en/wizard/HelpWithSubscription',
    'epic games store pass': 'https://www.epicgames.com/help/en-US/epic-games-store-c5719341124379/billing-support-c5719357508891',
    'humble choice': 'https://support.humblebundle.com/hc/en-us/articles/360036662 Humble-Choice-Frequently-Asked-Questions-FAQ',
    'instacart express': 'https://www.instacart.com/help/section/360007995632/instacart',
    'postmates unlimited': 'https://help.postmates.com/merchant/articles/how-do-i-cancel-my-postmates-unlimited-subscription-or-free-trial-for-merchants-and-restaurants-en-us',
    'classpass': 'https://classpass.com/account/settings',
    'fitbit premium': 'https://help.fitbit.com/articles/en_US/Help_article/2437.htm',
    'myfitnesspal premium': 'https://support.myfitnesspal.com/hc/en-us/articles/360032273612-How-do-I-cancel-my-Premium-subscription',
    'headspace': 'https://help.headspace.com/hc/en-us/articles/360046549213-How-to-cancel-your-subscription',
    'calm': 'https://support.calm.com/hc/en-us/articles/360002056274-How-do-I-cancel-my-subscription',
    'the washington post': 'https://helpcenter.washingtonpost.com/hc/en-us/articles/360040672431-Manage-your-subscription',
    'the guardian': 'https://www.theguardian.com/help/2022/nov/10/how-do-i-cancel-my-subscription',
    'readly': 'https://support.readly.com/hc/en-us/articles/213524589-How-do-I-cancel-my-subscription',
    'kindle unlimited': 'https://www.amazon.com/gp/help/customer/display.html?nodeId=G5L9F4XG3S2Y2T3S',
    'scribd': 'https://support.scribd.com/hc/en-us/articles/210134026-How-to-cancel-your-Premium-Membership',
    'norton 360': 'https://support.norton.com/sp/en/us/home/current/solutions/v58264319',
    'mcafee total protection': 'https://www.mcafee.com/support/?articleId=TS101331&page=shell&shell=article-view',
    'bitdefender': 'https://www.bitdefender.com/consumer/support/answer/2143/',
    'kaspersky internet security': 'https://support.kaspersky.com/us/14605',
    'github pro': 'https://docs.github.com/en/billing/managing-your-github-billing-settings/downgrading-your-github-subscription',
    'patreon': 'https://support.patreon.com/hc/en-us/articles/360000135326-How-do-I-cancel-my-membership-to-a-creator',
    'onlyfans': 'https://onlyfans.com/my/subscriptions/expired',
    'medium membership': 'https://help.medium.com/hc/en-us/articles/360018731333-Cancel-your-Medium-membership',
    'strava summit': 'https://support.strava.com/hc/en-us/articles/115000155250-Managing-your-Subscription',
    'goodreads choice': 'https://www.goodreads.com/choiceawards/best-books-2023',
    'shudder': 'https://support.shudder.com/en/support/solutions/articles/17000030588-how-do-i-cancel-my-shudder-subscription-',
    'mubi': 'https://mubi.com/support/articles/how-do-i-cancel-my-subscription',
    'curiositystream': 'https://help.curiositystream.com/hc/en-us/articles/360040713793-How-do-I-cancel-my-subscription',
    'plex pass': 'https://support.plex.tv/articles/201580107-how-do-i-cancel-my-plex-pass-subscription/',
    'vyprvpn': 'https://support.vyprvpn.com/hc/en-us/articles/360037741692-How-do-I-cancel-my-account',
    'surfshark': 'https://support.surfshark.com/hc/en-us/articles/360019239539-How-to-cancel-a-recurring-subscription',
    'expressvpn': 'https://www.expressvpn.com/support/subscription/cancel-subscription/',
    'purevpn': 'https://support.purevpn.com/how-to-cancel-your-account-or-subscription',
    'cyberghost vpn': 'https://support.cyberghostvpn.com/hc/en-us/articles/360000631899-How-to-Cancel-Your-CyberGhost-VPN-Subscription',
    'hotspot shield': 'https://support.hotspotshield.com/hc/en-us/articles/360024479532-How-to-cancel-your-Hotspot-Shield-Premium-subscription-auto-renewal-',
    'private internet access': 'https://www.privateinternetaccess.com/helpdesk/kb/articles/how-do-i-cancel-my-subscription',
    'protonvpn': 'https://protonvpn.com/support/cancel-subscription/',
    'zenmate vpn': 'https://support.zenmate.com/hc/en-us/articles/360000241649-How-can-I-cancel-my-subscription-',
    'ipvanish': 'https://support.ipvanish.com/hc/en-us/articles/360020444314-How-Do-I-Cancel-My-IPVanish-Subscription',
    'windscribe': 'https://windscribe.com/support/article/8/how-to-cancel-or-uncancel-your-subscription',
    'hide.me vpn': 'https://hide.me/en/support/kb/how-to-cancel-or-change-the-subscription/',
    'trust.zone': 'https://trust.zone/faq#billing',
    'ivpn': 'https://www.ivpn.net/knowledgebase/63/How-do-I-cancel-my-subscription.html',
    'mullvad vpn': 'https://mullvad.net/en/help/subscriptions-and-recurring-payments/',
    'ovpn': 'https://www.ovpn.com/en/faq/account/how-do-i-cancel-my-subscription/',
    'perfect privacy': 'https://www.perfect-privacy.com/en/manual/faq#cancel_subscription',
    'vpn unlimited': 'https://www.vpnunlimited.com/help/manuals/cancel-subscription',
    'zenefits': 'https://help.zenefits.com/Current_Administrators/Billing/Cancel_My_Zenefits_Account/How_do_I_cancel_my_Zenefits_account%3F',
    'foundersuite': 'https://www.foundersuite.com/account',
    'hunt a killer': 'https://support.huntakiller.com/hc/en-us/articles/360041285273-How-do-I-cancel-my-subscription',
    'ipsy glam bag': 'https://help.ipsy.com/hc/en-us/articles/360049752532-How-do-I-cancel-my-membership',
    'fabfitfun': 'https://support.fabfitfun.com/hc/en-us/articles/360035974952-How-do-I-cancel-my-membership',
    'cratejoy': 'https://support.cratejoy.com/hc/en-us/articles/202645604-Cancel-Your-Subscription',
    'loot crate': 'https://help.lootcrate.com/hc/en-us/articles/360002492572-How-do-I-cancel-my-subscription',
    'sephora play!': 'https://www.sephora.com/beauty/subscription-box',
    'stitch fix': 'https://support.stitchfix.com/hc/en-us/articles/360017124974-How-to-cancel-your-Fix-delivery-or-pause-your-service',
    'hellofresh': 'https://www.hellofresh.com/about/how-to-cancel-hellofresh-subscription',
    'blue apron': 'https://support.blueapron.com/hc/en-us/articles/360049429712-How-do-I-cancel-my-account-',
    'dollar shave club': 'https://help.dollarshaveclub.com/hc/en-us/articles/360034633713-How-do-I-cancel-my-plan',
    'birchbox': 'https://support.birchbox.com/hc/en-us/articles/201943033-How-to-Cancel-Your-Subscription',
    'barkbox': 'https://barkbox.com/account/login',
    'book of the month': 'https://www.bookofthemonth.com/cancel-membership',
    'rachio': 'https://support.rachio.com/en_us/how-do-i-cancel-my-rachio-subscription-Bye-bye-S8Jp0J7F',
    'ring protect': 'https://support.ring.com/hc/en-us/articles/360022109431-Cancel-a-Ring-Subscription',
    'simplisafe': 'https://support.simplisafe.com/articles/account-and-billing/how-do-i-cancel-my-monitoring-service/6344793f77e73236056f5a34',
    'wyze': 'https://support.wyze.com/hc/en-us/articles/360022543112-Cancel-or-change-your-Wyze-Services-subscription',
    'arlo smart': 'https://kb.arlo.com/000062483/How-do-I-cancel-or-change-my-Arlo-subscription-plan',
    'nest aware': 'https://support.google.com/googlenest/answer/9233159?hl=en',
    'blink subscription': 'https://support.blinkforhome.com/en_US/subscriptions/managing-your-subscription',
    'eufy security': 'https://support.eufylife.com/s/article/eufy-security-storage-subscription-cancellation-and-refund-policy',
    'abode': 'https://support.goabode.com/docs/billing-subscription-management',
    'vivint': 'https://www.vivint.com/company/policies/cancellation',
    'frontpoint': 'https://support.frontpointsecurity.com/hc/en-us/articles/360044558292-How-do-I-cancel-my-service-',
    'adt pulse': 'https://www.adt.com/help/cancellation',
    'xfinity home': 'https://www.xfinity.com/support/articles/cancel-my-xfinity-services',
    'trend micro': 'https://helpcenter.trendmicro.com/en-us/article/tmka-10493',
    'webroot': 'https://www.webroot.com/us/en/support/support-billing-subscriptions',
    'avast premium': 'https://support.avast.com/en-us/article/126/',
    'avira prime': 'https://support.avira.com/hc/en-us/articles/360000744025-How-do-I-cancel-my-Avira-subscription',
    'sophos home': 'https://support.home.sophos.com/hc/en-us/articles/360000995163-Cancel-Sophos-Home-Premium-subscription',
    'f-secure': 'https://www.f-secure.com/en/support/support-request',
    'bullguard': 'https://www.bullguard.com/support/product-guides/bullguard-account/subscriptions.aspx',
    'g data': 'https://www.gdatasoftware.com/faq/consumer/i-would-like-to-cancel-my-subscription-how-can-i-do-that',
    'emsisoft': 'https://help.emsisoft.com/en/topic/emsisoft-business-security-quick-start-guide/',
    'vipre': 'https://support.vipre.com/support/solutions/articles/1000271790-how-to-cancel-or-manage-your-vipre-antivirus-home-subscription',
    'totalav': 'https://support.totalav.com/en/kb/article/30/cancelling-your-totalav-account',
    'malwarebytes premium': 'https://support.malwarebytes.com/hc/en-us/articles/360040411833-Cancel-your-subscription',
    'comodo internet security': 'https://help.comodo.com/topic-459-1-1049-15222-Managing-Your-Subscriptions.html',
    'zonealarm': 'https://support.zonealarm.com/hc/en-us/articles/360001099612-How-to-cancel-your-ZoneAlarm-subscription',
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
