"use client"

import { format } from "date-fns"
import { MoreVertical, Pencil, Trash2 } from "lucide-react"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { Subscription } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"


interface SubscriptionSummaryProps {
  subscriptions: Subscription[]
  onEdit: (subscription: Subscription) => void
  onDelete: (id: string) => void
}

function UsageIndicator({ usage }: { usage: boolean[] }) {
    const totalDays = usage.length;
    const usedDays = usage.filter(Boolean).length;
    const usagePercentage = totalDays > 0 ? (usedDays / totalDays) * 100 : 0;
  
    let colorClass = "bg-gray-400";
    if (usagePercentage > 70) colorClass = "bg-green-500";
    else if (usagePercentage > 30) colorClass = "bg-yellow-500";
    else if (totalDays > 0) colorClass = "bg-red-500";
  
    return (
      <div className="flex items-center gap-2">
        <div className="w-20 h-2 bg-muted rounded-full">
          <div
            className={`h-2 rounded-full ${colorClass}`}
            style={{ width: `${usagePercentage}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground">{usedDays}/{totalDays} days</span>
      </div>
    );
  }

export default function SubscriptionSummary({ subscriptions, onEdit, onDelete }: SubscriptionSummaryProps) {
  if (subscriptions.length === 0) {
    return (
      <div className="col-span-full text-center py-12 bg-card rounded-lg">
        <p className="text-muted-foreground text-lg font-medium">No subscriptions yet.</p>
        <p className="text-muted-foreground mt-1">Click "Add Subscription" to get started!</p>
      </div>
    )
  }

  return (
    <Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Service Name</TableHead>
            <TableHead>Monthly Cost</TableHead>
            <TableHead>Next Billing</TableHead>
            <TableHead>Date Added</TableHead>
            <TableHead>Usage Activity</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {subscriptions.map((sub) => (
            <TableRow key={sub.id}>
              <TableCell className="font-medium">{sub.name}</TableCell>
              <TableCell>${sub.cost.toFixed(2)}</TableCell>
              <TableCell>{sub.renewalDate ? format(sub.renewalDate, "MMM d, yyyy") : 'N/A'}</TableCell>
              <TableCell>{sub.dateAdded ? format(sub.dateAdded, "MMM d, yyyy"): 'N/A'}</TableCell>
              <TableCell><UsageIndicator usage={sub.usage} /></TableCell>
              <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(sub)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    <span>Edit</span>
                  </DropdownMenuItem>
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
                                  This will permanently delete your "{sub.name}" subscription from your records.
                              </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDelete(sub.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                          </AlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
                </DropdownMenuContent>
              </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
