'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';
import { AuthCard } from '@/components/auth/auth-card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// No email/password fields here — the server already knows which user is
// mid-challenge via the signed `better-auth.two_factor` cookie set right
// after sign-in (src/lib/auth.ts's `two-factor` plugin). This page can
// only be reached that way; landing here without a pending challenge just
// makes `verifyTotp`/`verifyBackupCode` fail with an invalid-cookie error.
export function Login2faForm() {
  const router = useRouter();
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!code.trim()) {
      setError(useBackupCode ? 'Enter one of your backup codes.' : 'Enter the 6-digit code from your authenticator app.');
      return;
    }
    setIsVerifying(true);
    const { error: verifyError } = useBackupCode
      ? await authClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice })
      : await authClient.twoFactor.verifyTotp({ code: code.trim(), trustDevice });
    setIsVerifying(false);
    if (verifyError) {
      setError(verifyError.message ?? 'That code is incorrect or has expired.');
      return;
    }
    router.push('/');
    router.refresh();
  };

  return (
    <AuthCard
      title="Two-factor verification"
      description={useBackupCode ? 'Enter one of your unused backup codes.' : 'Enter the 6-digit code from your authenticator app.'}
    >
      <p aria-live="polite" className="sr-only">
        {useBackupCode ? 'Switched to backup code entry.' : 'Switched to authenticator app code entry.'}
      </p>
      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="2fa-code">{useBackupCode ? 'Backup code' : 'Authenticator code'}</Label>
          <Input
            id="2fa-code"
            autoFocus
            inputMode={useBackupCode ? 'text' : 'numeric'}
            autoComplete="one-time-code"
            maxLength={useBackupCode ? 20 : 6}
            placeholder={useBackupCode ? 'xxxx-xxxx' : '123456'}
            value={code}
            onChange={(e) => setCode(useBackupCode ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
            aria-invalid={!!error}
            aria-describedby={error ? '2fa-code-error' : undefined}
          />
        </div>
        {error && (
          <p id="2fa-code-error" role="alert" className="text-sm text-error">
            {error}
          </p>
        )}
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" checked={trustDevice} onChange={(e) => setTrustDevice(e.target.checked)} aria-describedby="trust-hint" className="mt-0.5 size-5 shrink-0" />
          <span>Trust this device for 30 days
            <span id="trust-hint" className="block text-text-secondary">No code is asked here next time. Tick only on your own phone or computer.</span>
          </span>
        </label>
        <Button type="submit" disabled={isVerifying} className="w-full bg-gold text-gold-foreground hover:bg-gold/85">
          {isVerifying ? 'Verifying...' : 'Verify'}
        </Button>
      </form>
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          setUseBackupCode((v) => !v);
          setCode('');
          setError(null);
        }}
        className="text-sm text-text-secondary"
      >
        {useBackupCode ? 'Use my authenticator app instead' : 'Use a backup code instead'}
      </Button>
    </AuthCard>
  );
}
