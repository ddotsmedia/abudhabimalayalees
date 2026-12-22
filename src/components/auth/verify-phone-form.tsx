'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { AuthCard } from '@/components/auth/auth-card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// Matches the server's own `phone-otp:send:user:*` rate limit
// (src/server/trpc/routers/auth.ts) — this is a client-side UX cooldown
// on top of that real server-side enforcement, not a substitute for it.
const RESEND_COOLDOWN_SECONDS = 60;

function formatTimer(seconds: number) {
  return `00:${seconds.toString().padStart(2, '0')}`;
}

export function VerifyPhoneForm() {
  const router = useRouter();
  const sendOTP = trpc.auth.sendPhoneOTP.useMutation();
  const verifyOTP = trpc.auth.verifyPhoneOTP.useMutation();

  const [phoneDigits, setPhoneDigits] = useState('');
  const [code, setCode] = useState('');
  const [sentMethod, setSentMethod] = useState<'whatsapp' | 'sms' | 'none' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeInputRef = useRef<HTMLInputElement>(null);

  const phoneNumber = `+971${phoneDigits}`;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSend = async () => {
    setError(null);
    if (phoneDigits.length !== 9) {
      setError('Enter your 9-digit UAE mobile number after the +971 prefix.');
      return;
    }
    try {
      const result = await sendOTP.mutateAsync({ phoneNumber });
      setSentMethod(result.method);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setTimeout(() => codeInputRef.current?.focus(), 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a code. Please try again.');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.length !== 6) {
      setError('Enter the 6-digit code you received.');
      return;
    }
    try {
      await verifyOTP.mutateAsync({ phoneNumber, code });
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code is incorrect or has expired.');
    }
  };

  if (!sentMethod) {
    return (
      <AuthCard title="Verify your phone" description="Add your UAE mobile number to secure your account.">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Phone number</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-text-secondary">+971</span>
              <Input
                id="phone"
                autoFocus
                inputMode="numeric"
                maxLength={9}
                placeholder="501234567"
                value={phoneDigits}
                onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 9))}
                aria-invalid={!!error}
                aria-describedby={error ? 'phone-error' : undefined}
              />
            </div>
          </div>
          {/* Delivery is chosen automatically server-side (WhatsApp first,
              SMS fallback) — this reflects what will actually be used
              rather than offering a real per-request override, which the
              backend doesn't support. See BLOCKERS.md #107.
              Registration Phase 8.2 — this is descriptive text, not a
              labeled control, so it's a plain heading-style paragraph
              rather than a dangling `<Label>` with nothing to associate
              to. */}
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium text-gold-foreground">Delivery method</p>
            <p className="text-xs text-text-secondary">We&apos;ll send your code via WhatsApp if available, otherwise SMS.</p>
          </div>
          {error && (
            <p id="phone-error" role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <Button
            type="button"
            disabled={sendOTP.isPending}
            onClick={handleSend}
            className="w-full bg-gold text-gold-foreground hover:bg-gold/85"
          >
            {sendOTP.isPending ? 'Sending...' : 'Send code'}
          </Button>
        </div>
        <Link href="/" className="text-center text-sm text-text-secondary hover:underline">
          Skip for now
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Enter your code"
      description={`We sent a 6-digit code via ${sentMethod === 'whatsapp' ? 'WhatsApp' : sentMethod === 'sms' ? 'SMS' : 'the server log'} to ${phoneNumber}.`}
    >
      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone-code">Verification code</Label>
          <Input
            id="phone-code"
            ref={codeInputRef}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            aria-invalid={!!error}
            aria-describedby={error ? 'phone-code-error' : undefined}
          />
        </div>
        {error && (
          <p id="phone-code-error" role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <Button type="submit" disabled={verifyOTP.isPending} className="w-full bg-gold text-gold-foreground hover:bg-gold/85">
          {verifyOTP.isPending ? 'Verifying...' : 'Verify phone'}
        </Button>
      </form>
      <div className="flex flex-col items-center gap-1 text-sm text-text-secondary">
        {/* Same "don't announce every tick" reasoning as verify-email-form.tsx. */}
        <Button type="button" variant="ghost" disabled={cooldown > 0 || sendOTP.isPending} onClick={handleSend}>
          {sendOTP.isPending ? 'Resending...' : cooldown > 0 ? `Resend code in ${formatTimer(cooldown)}` : 'Resend code'}
        </Button>
        <p aria-live="polite" className="sr-only">
          {cooldown === 0 && !sendOTP.isPending ? 'You can resend the code now.' : ''}
        </p>
        <Link href="/" className="hover:underline">
          Skip for now
        </Link>
      </div>
    </AuthCard>
  );
}
