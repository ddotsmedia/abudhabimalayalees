'use client';

import { useState, type FormEvent } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function CheckMemberForm() {
  const [number, setNumber] = useState('');
  const check = trpc.admGroupRegistrations.check.useMutation();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    check.mutate({ membershipNumber: number });
  };
  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <div>
        <Label htmlFor="check-number" className="mb-1.5">Membership number</Label>
        <Input id="check-number" value={number} onChange={(e) => { setNumber(e.target.value); check.reset(); }} placeholder="ADM-00012" required maxLength={20} className="h-12 text-lg" />
      </div>
      <Button type="submit" disabled={check.isPending} className="min-h-12 text-base">Check</Button>
      {check.data && (
        <p role="status" data-testid="check-result" className={`rounded-2xl p-6 text-center text-2xl font-bold ${check.data.valid ? 'bg-[#e3f5ea] text-[#0b6b3a]' : 'bg-[#fdecec] text-[#a11d1d]'}`}>
          {check.data.valid ? 'Valid member' : 'Not valid'}
        </p>
      )}
      {check.error && <p role="alert" className="text-sm text-error">{check.error.message}</p>}
    </form>
  );
}
