'use client';

import { useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QUOTE_URGENCY_VALUES } from '@/server/db/schema/enums';

type Urgency = (typeof QUOTE_URGENCY_VALUES)[number];

// Business Directory Phase 9.2 task 3 — "product detail page shows
// 'Request Quote' button, opens modal (quantity input + notes +
// urgency selector)." Signed-out visitors get a login-redirect link
// instead of the modal, same pattern `ServiceBookingCalendar` already
// uses for its own booking action — same reasoning: `quotes.requestQuote`
// is `protectedProcedure` and needs a real `members` profile behind it.
export function RequestQuoteButton({ productId, productName, businessId }: { productId: string; productName: string; businessId: string }) {
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [urgency, setUrgency] = useState<Urgency>('standard');
  const [submitted, setSubmitted] = useState(false);

  const requestQuote = trpc.quotes.requestQuote.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setQuantity('');
      setNotes('');
      setUrgency('standard');
    },
  });

  if (!session?.user) {
    return (
      <Button render={<Link href={`/login?redirect=/business-directory/${businessId}/products/${productId}`} />} className="bg-gold text-gold-foreground hover:bg-gold/85">
        <FileText className="size-4" />
        Request Quote
      </Button>
    );
  }

  return (
    <>
      <Button
        className="bg-gold text-gold-foreground hover:bg-gold/85"
        onClick={() => {
          setSubmitted(false);
          setOpen(true);
        }}
      >
        <FileText className="size-4" />
        Request Quote
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
          <DialogTitle>Request a Quote — {productName}</DialogTitle>

          {submitted ? (
            <div className="mt-4 rounded-lg bg-success/10 p-3 text-sm text-success">
              Your quote request has been sent to the supplier. Track it under{' '}
              <Link href="/dashboard/my-quote-requests" className="underline">
                My Quote Requests
              </Link>
              .
            </div>
          ) : (
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const qty = Number(quantity);
                if (!qty || qty < 1) return;
                requestQuote.mutate({ productId, quantity: qty, urgency, notes: notes.trim() || undefined });
              }}
            >
              <Label className="flex flex-col items-start gap-1">
                Quantity
                <Input type="number" min={1} inputMode="numeric" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </Label>

              <Label className="flex flex-col items-start gap-1">
                Urgency
                <Select value={urgency} onValueChange={(v) => v && setUrgency(v as Urgency)}>
                  <SelectTrigger aria-label="Urgency" className="h-9 w-full rounded-lg bg-background text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </Label>

              <Label className="flex flex-col items-start gap-1">
                Notes (optional)
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Delivery address, customization, etc."
                />
              </Label>

              {requestQuote.error && <p className="text-sm text-error">{requestQuote.error.message}</p>}

              <Button type="submit" disabled={requestQuote.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {requestQuote.isPending ? 'Sending...' : 'Send Request'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
