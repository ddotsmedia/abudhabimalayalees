'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { authClient } from '@/lib/auth-client';
import { AuthCard } from '@/components/auth/auth-card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// Matches the Better Auth `email-otp` plugin's own send-verification-otp
// rate limit (auth.ts) — this is a client-side UX cooldown on top of that
// real server-side enforcement, not a substitute for it.
const RESEND_COOLDOWN_SECONDS = 60;

function formatTimer(seconds: number) {
  return `00:${seconds.toString().padStart(2, '0')}`;
}

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  // A code was already sent (auth.ts's sendVerificationOnSignUp fires right
  // at signup) — start the cooldown immediately rather than double-sending.
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!email) {
    return (
      <AuthCard title="Missing email" description="We couldn't tell which account to verify.">
        <Link href="/register" className="inline-flex min-h-11 items-center text-center text-sm font-medium text-gold-text hover:underline">
          Back to registration
        </Link>
      </AuthCard>
    );
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setIsVerifying(true);
    const { error: verifyError } = await authClient.emailOtp.verifyEmail({ email, otp: code });
    setIsVerifying(false);
    if (verifyError) {
      setError(verifyError.message ?? 'That code is incorrect or has expired.');
      return;
    }
    // Registration Phase 1.3 continues the flow here rather than going
    // straight to the dashboard.
    router.push('/verify-phone');
    router.refresh();
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setError(null);
    setResendMessage(null);
    setIsResending(true);
    const { error: resendError } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' });
    setIsResending(false);
    if (resendError) {
      setError(resendError.message ?? 'Could not resend the code. Please try again shortly.');
      return;
    }
    setCooldown(RESEND_COOLDOWN_SECONDS);
    setResendMessage('A new code is on its way.');
    inputRef.current?.focus();
  };

  return (
    <AuthCard title="Verify your email" description={`Enter the 6-digit code we sent to ${email}.`}>
      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="code">Verification code</Label>
          <Input
            id="code"
            ref={inputRef}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            aria-invalid={!!error}
            aria-describedby={error ? 'code-error' : undefined}
          />
        </div>
        {error && (
          <p id="code-error" role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        {resendMessage && !error && (
          <p aria-live="polite" className="text-sm text-text-secondary">
            {resendMessage}
          </p>
        )}
        <Button type="submit" disabled={isVerifying} className="w-full bg-gold text-gold-foreground hover:bg-gold/85">
          {isVerifying ? 'Verifying...' : 'Verify email'}
        </Button>
      </form>
      <div className="flex flex-col items-center gap-1 text-sm text-text-secondary">
        {/* The ticking countdown itself is deliberately NOT a live region —
            announcing every one-second tick would be constant screen-reader
            noise. Only the one meaningful transition (cooldown reaching
            zero) is announced, via the visually-hidden text below. */}
        <Button type="button" variant="ghost" disabled={cooldown > 0 || isResending} onClick={handleResend}>
          {isResending ? 'Resending...' : cooldown > 0 ? `Resend code in ${formatTimer(cooldown)}` : 'Resend code'}
        </Button>
        <p aria-live="polite" className="sr-only">
          {cooldown === 0 && !isResending ? 'You can resend the code now.' : ''}
        </p>
        <Link href="/verify-phone" className="hover:underline">
          Skip for now
        </Link>
      </div>
    </AuthCard>
  );
}
