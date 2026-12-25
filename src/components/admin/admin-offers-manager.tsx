'use client';

import { useState, type FormEvent } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const EMPTY = { id: undefined as string | undefined, businessName: '', offer: '', details: '', area: '', phone: '', website: '', validUntil: '', isPublished: true };
const FIELDS = [
  { key: 'businessName', label: 'Business name', required: true, max: 160 },
  { key: 'offer', label: 'Offer, for example "10% off all meals"', required: true, max: 200 },
  { key: 'area', label: 'Area', required: true, max: 120 },
  { key: 'phone', label: 'Phone (optional)', type: 'tel', max: 20 },
  { key: 'website', label: 'Website, starting with https:// (optional)', type: 'url', max: 500 },
  { key: 'validUntil', label: 'Last valid day (optional)', type: 'date' },
] as const;

export function AdminOffersManager() {
  const utils = trpc.useUtils();
  const { data: offers, error } = trpc.offers.adminList.useQuery();
  const [form, setForm] = useState<typeof EMPTY | null>(null);
  const refresh = () => utils.offers.invalidate();
  const save = trpc.offers.adminSave.useMutation({ onSuccess: () => { setForm(null); void refresh(); } });
  const remove = trpc.offers.adminDelete.useMutation({ onSuccess: refresh });
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dubai' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (form) save.mutate(form);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Partner offers</h1>
          <p className="text-sm text-text-secondary">Add an offer only after the business has agreed to it. Only admins see the offers. The website shows the company name, area and website on the Support partners page.</p>
        </div>
        {!form && <Button className="min-h-11" onClick={() => { save.reset(); setForm(EMPTY); }}>Add offer</Button>}
      </div>

      {form && (
        <form onSubmit={submit} className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <Label htmlFor={`offer-${f.key}`} className="mb-1.5">{f.label}</Label>
              <Input id={`offer-${f.key}`} type={'type' in f ? f.type : 'text'} maxLength={'max' in f ? f.max : undefined} required={'required' in f} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="h-11" />
            </div>
          ))}
          <div className="sm:col-span-2">
            <Label htmlFor="offer-details" className="mb-1.5">Details and conditions (optional)</Label>
            <Textarea id="offer-details" rows={3} maxLength={1000} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} />
          </div>
          <label className="flex min-h-11 items-center gap-2 sm:col-span-2">
            <input type="checkbox" className="size-5" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} /> Show the company on the website
          </label>
          {save.error && <p role="alert" className="text-sm text-error sm:col-span-2">Could not save. Check the phone number and that the website starts with https://</p>}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" className="min-h-11" disabled={save.isPending}>{save.isPending ? 'Saving...' : 'Save offer'}</Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setForm(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {(error || remove.error) && <p role="alert" className="mt-6 text-error">{(error ?? remove.error)?.message}</p>}
      {offers?.length === 0 && !form && <p className="mt-6 rounded-2xl border border-border bg-card p-8 text-center text-text-secondary">No offers yet.</p>}
      <ul className="mt-6 space-y-3">
        {offers?.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="min-w-0">
              <p className="font-semibold">{o.offer}</p>
              <p className="text-sm text-text-secondary">
                {o.businessName}, {o.area} · {!o.isPublished ? 'Company hidden' : o.validUntil && o.validUntil < today ? 'Offer ended, company still on the website' : 'Company on the website'}
                {o.validUntil ? ` · until ${o.validUntil}` : ''}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={() => { save.reset(); setForm({ id: o.id, businessName: o.businessName, offer: o.offer, details: o.details ?? '', area: o.area, phone: o.phone ?? '', website: o.website ?? '', validUntil: o.validUntil ?? '', isPublished: o.isPublished }); window.scrollTo({ top: 0 }); }}>Edit</Button>
              <Button variant="outline" className="min-h-11 text-error" disabled={remove.isPending} onClick={() => { if (confirm(`Delete the offer from ${o.businessName}?`)) remove.mutate({ id: o.id }); }}>Delete</Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
