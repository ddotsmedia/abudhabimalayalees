'use client';

import { useState, type FormEvent } from 'react';
import { MessageCircle, MessageSquarePlus } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { InquirySource } from '@/server/db/schema/enums';

// Business Directory Phase 11.3 task 1 -- the "Get Quote"/"Contact
// Supplier"/"Request Information" CTA. Labeled "Contact Supplier"
// specifically to stay distinct from Business Directory Phase 9.2's
// own "Request Quote" button (`RequestQuoteButton`, still present on
// product pages) -- that flow is a structured, member-gated B2B RFQ
// (quantity/urgency); this is the new, broader, anonymous-friendly
// general inquiry this phase's own task 3 describes. Both CTAs can
// coexist on a product page without confusion since they're now
// visually and functionally distinct.
//
// Task 5's "inquiry source (product page vs business page vs
// search)" -- `baseSource` is the literal page this button was
// rendered on ('business_page' on /business-directory/[id],
// 'product_page' on the product detail page); overridden to 'search'
// at submit time when `document.referrer` shows the visitor actually
// arrived via the business directory listing or advanced-search page
// -- a real signal, not a guess, and not a third CTA this phase's own
// task 1 never asked the search page to have.
function resolveSource(baseSource: InquirySource): InquirySource {
  if (typeof document === 'undefined' || !document.referrer) return baseSource;
  try {
    const referrerPath = new URL(document.referrer).pathname;
    if (referrerPath === '/business-directory' || referrerPath.startsWith('/business-directory/search')) return 'search';
  } catch {
    // Malformed/unparseable referrer -- fall back to the base source.
  }
  return baseSource;
}

// Task 1's "always visible (sticky on mobile)." A fixed bottom bar on
// mobile (`fixed inset-x-0 bottom-0`, only up to the `sm` breakpoint --
// this app's own "mobile-first" standing rule), a normal inline button
// on desktop where the page is wide enough that a fixed CTA would just
// cover content for no benefit.
export function InquiryButton({
  businessId,
  businessName,
  productId,
  productName,
  source: baseSource,
  whatsapp,
}: {
  businessId: string;
  businessName: string;
  productId?: string;
  productName?: string;
  source: InquirySource;
  whatsapp?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submitInquiry = trpc.inquiries.submitInquiry.useMutation({
    onSuccess: () => setSubmitted(true),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submitInquiry.mutate({
      businessId,
      productId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      company: company.trim() || undefined,
      message: message.trim(),
      source: resolveSource(baseSource),
    });
  }

  function openDialog() {
    setName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setMessage('');
    setSubmitted(false);
    setOpen(true);
  }

  // A business with a WhatsApp number is contacted there directly. The message form is only for older
  // listings that never gave one.
  const digits = whatsapp?.replace(/\D/g, '');
  const about = productName ? ` I am asking about ${productName}.` : '';
  const waHref = digits ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hi, I found ${businessName} on Abudhabi Malayalees.${about}`)}` : null;

  if (waHref) {
    return (
      <>
        <div className="fixed inset-x-0 bottom-(--bottom-bar) z-30 border-t border-border bg-card p-3 shadow-[0_-2px_8px_rgba(0,0,0,0.08)] sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#128C7E] px-4 text-sm font-semibold text-white sm:w-auto">
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
        <div className="h-16 sm:hidden" aria-hidden />
      </>
    );
  }

  return (
    <>
      <div className="fixed inset-x-0 bottom-(--bottom-bar) z-30 border-t border-border bg-card p-3 shadow-[0_-2px_8px_rgba(0,0,0,0.08)] sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <Button type="button" className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto" onClick={openDialog}>
          <MessageSquarePlus className="size-4" />
          Contact Supplier
        </Button>
      </div>
      {/* Reserves the same height the fixed bar occupies on mobile so
          it never overlaps page content sitting right below it. */}
      <div className="h-16 sm:hidden" aria-hidden />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[92vw] max-w-md rounded-xl bg-card p-6">
          <DialogTitle>Contact {businessName}{productName ? ` about ${productName}` : ''}</DialogTitle>

          {submitted ? (
            <div className="mt-4 rounded-lg bg-success/10 p-3 text-sm text-success">
              Your message has been sent to {businessName}. They&apos;ll get back to you directly.
            </div>
          ) : (
            <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
              <Label className="flex flex-col items-start gap-1">
                Name
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required />
              </Label>
              <Label className="flex flex-col items-start gap-1">
                Email
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} required />
              </Label>
              <Label className="flex flex-col items-start gap-1">
                Phone
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} required />
              </Label>
              <Label className="flex flex-col items-start gap-1">
                Company (optional)
                <Input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={200} />
              </Label>
              <Label className="flex flex-col items-start gap-1">
                Message
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  required
                  placeholder="What are you looking for?"
                />
              </Label>

              {submitInquiry.error && <p className="text-sm text-error">{submitInquiry.error.message}</p>}

              <Button type="submit" disabled={submitInquiry.isPending} className="bg-gold text-gold-foreground hover:bg-gold/85">
                {submitInquiry.isPending ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
