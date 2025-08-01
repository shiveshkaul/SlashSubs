"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { format } from "date-fns"
import React from "react"

import { Button } from "@/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Calendar } from "@/components/ui/calendar"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Subscription, SubscriptionCategory } from "@/lib/types"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  cost: z.coerce.number().positive("Cost must be a positive number."),
  renewalDate: z.date({ required_error: "A renewal date is required." }),
  category: z.enum(['streaming', 'music', 'saas', 'other']),
})

type FormValues = z.infer<typeof formSchema>;

interface AddSubscriptionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: any) => void;
  subscription?: Omit<Subscription, 'userId' | 'dateAdded' | 'usage'>; 
}

export default function AddSubscriptionSheet({ open, onOpenChange, onSave, subscription }: AddSubscriptionSheetProps) {
  const isEditing = !!subscription;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: subscription?.name ?? "",
      cost: subscription?.cost ?? 0,
      renewalDate: subscription?.renewalDate ? new Date(subscription.renewalDate) : new Date(),
      category: subscription?.category ?? 'other',
    },
  })

  function onSubmit(data: FormValues) {
    if (isEditing) {
      onSave({ ...subscription, ...data });
    } else {
      onSave(data)
    }
  }

  // Reset form when sheet is closed or when the subscription to edit changes
  React.useEffect(() => {
    if (open) {
      form.reset({
        name: subscription?.name ?? "",
        cost: subscription?.cost ?? 0,
        renewalDate: subscription?.renewalDate ? new Date(subscription.renewalDate) : new Date(),
        category: subscription?.category ?? 'other',
      });
    }
  }, [subscription, open, form]);


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="font-headline">{isEditing ? 'Edit Subscription' : 'Add New Subscription'}</SheetTitle>
          <SheetDescription>{isEditing ? 'Update the details of your subscription.' : 'Enter the details of your subscription to start tracking.'}</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
            <div className="space-y-6 py-6 flex-1">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subscription Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Netflix" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Monthly Cost ($)</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" placeholder="e.g. 15.49" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="renewalDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Next Renewal Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date("1900-01-01")}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="streaming">Streaming</SelectItem>
                        <SelectItem value="music">Music</SelectItem>
                        <SelectItem value="saas">SaaS</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <SheetFooter>
                <Button type="submit">{isEditing ? 'Save Changes' : 'Save Subscription'}</Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}
