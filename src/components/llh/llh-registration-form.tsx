'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const GENDER_VALUES = ['male', 'female', 'other'] as const;

export function LlhRegistrationForm() {
  const submit = trpc.llhRegistrations.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [emiratesId, setEmiratesId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<(typeof GENDER_VALUES)[number] | ''>('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2 || emiratesId.trim().length < 5 || phone.trim().length < 5) {
      setFormError('Fill in your name, Emirates ID, and phone number.');
      return;
    }

    try {
      await submit.mutateAsync({
        fullName: fullName.trim(),
        emiratesId: emiratesId.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || undefined,
        area: area.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not submit. Check your inputs.');
    }
  };

  if (submit.isSuccess) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <CheckCircle2 className="size-10 text-gold" strokeWidth={1.5} />
        <p className="font-heading text-lg font-semibold text-foreground">Registration received</p>
        <p className="text-sm text-text-secondary">
          Thank you — someone from the community team will contact you soon.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="emiratesId">Emirates ID</Label>
          <Input id="emiratesId" value={emiratesId} onChange={(e) => setEmiratesId(e.target.value)} placeholder="784-XXXX-XXXXXXX-X" required />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dob">Date of birth</Label>
          <Input id="dob" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Gender</Label>
          <Select value={gender} onValueChange={(v) => setGender((v as typeof gender) ?? '')}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Prefer not to say" />
            </SelectTrigger>
            <SelectContent>
              {GENDER_VALUES.map((g) => (
                <SelectItem key={g} value={g}>
                  {g[0].toUpperCase() + g.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="area">Area</Label>
          <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Musaffah" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </div>

      {formError && <p className="text-sm text-error">{formError}</p>}

      <Button type="submit" disabled={submit.isPending} className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {submit.isPending ? 'Submitting...' : 'Submit registration'}
      </Button>
    </form>
  );
}
