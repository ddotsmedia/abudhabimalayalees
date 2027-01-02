'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

// SEO Phase 6.1 task 4 — same "only actually shown during one step of a
// gated flow" reasoning as profile-qr-button.tsx's identical change; this
// card is mounted on /account/security for every visitor, but the QR
// canvas itself only renders during the `setup-verify` step of opting
// into MFA.
const QRCodeCanvas = dynamic(() => import('qrcode.react').then((m) => m.QRCodeCanvas), { ssr: false });

type Step = 'status' | 'enable-password' | 'setup-verify' | 'disable-password' | 'regenerate-password' | 'show-new-codes';

function downloadBackupCodes(codes: string[]) {
  const blob = new Blob(
    [`Abudhabi Malayalees — two-factor backup codes\nEach code can only be used once.\n\n${codes.join('\n')}\n`],
    { type: 'text/plain' }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = 'abudhabimalayalees-backup-codes.txt';
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function SecurityMfaCard() {
  const { data: session, isPending } = authClient.useSession();
  const [step, setStep] = useState<Step>('status');
  const [password, setPassword] = useState('');
  const [totpURI, setTotpURI] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const stepContainerRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);
  const forget = trpc.auth.forgetTrustedDevices.useMutation({
    onSuccess: () => toast.success('Done. Every device will ask for the code again.'),
    onError: () => toast.error('Could not do that. Please try again.'),
  });

  // Registration Phase 8.2 — this is a multi-step wizard rendered as one
  // big conditional block with no page navigation between steps; without
  // this, a screen-reader user who clicks "Enable MFA" gets no
  // announcement that a password form appeared, and keyboard focus just
  // stays on the now-removed button. `aria-live="polite"` on the
  // container announces the new step's content; moving focus to its
  // first control is the other half of the fix the plain aria-live alone
  // wouldn't cover. Skipped on the very first render — this card can sit
  // well below the fold on /account/security, and stealing focus onto it
  // the moment the page loads (before the user has even reached it via
  // Tab) would be its own accessibility bug.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const firstField = stepContainerRef.current?.querySelector<HTMLElement>('input, button');
    firstField?.focus();
  }, [step]);

  if (isPending || !session) return null;

  const mfaEnabled = session.user.twoFactorEnabled;
  const manualKey = totpURI ? new URL(totpURI).searchParams.get('secret') : null;

  const resetToStatus = () => {
    setStep('status');
    setPassword('');
    setTotpURI(null);
    setBackupCodes(null);
    setVerifyCode('');
    setError(null);
  };

  const handleStartEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsBusy(true);
    const { data, error: enableError } = await authClient.twoFactor.enable({ password });
    setIsBusy(false);
    if (enableError) {
      setError(enableError.message ?? 'Could not start MFA setup. Check your password.');
      return;
    }
    if (data.method !== 'totp') {
      setError('MFA setup returned unexpected format.');
      return;
    }
    setTotpURI(data.totpURI);
    setBackupCodes(data.backupCodes);
    setStep('setup-verify');
  };

  const handleConfirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (verifyCode.length !== 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setIsBusy(true);
    const { error: verifyError } = await authClient.twoFactor.verifyTotp({ code: verifyCode });
    setIsBusy(false);
    if (verifyError) {
      setError(verifyError.message ?? 'That code is incorrect. Check the time on your device and try again.');
      return;
    }
    resetToStatus();
  };

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsBusy(true);
    const { error: disableError } = await authClient.twoFactor.disable({ password });
    setIsBusy(false);
    if (disableError) {
      setError(disableError.message ?? 'Could not disable MFA. Check your password.');
      return;
    }
    resetToStatus();
  };

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsBusy(true);
    const { data, error: regenError } = await authClient.twoFactor.generateBackupCodes({ password });
    setIsBusy(false);
    if (regenError) {
      setError(regenError.message ?? 'Could not regenerate backup codes. Check your password.');
      return;
    }
    setBackupCodes(data.backupCodes);
    setPassword('');
    setStep('show-new-codes');
  };

  return (
    <Card className="rounded-lg shadow-sm ring-border">
      <CardHeader>
        <CardTitle className="font-heading text-lg">Two-step sign-in</CardTitle>
        <CardDescription>
          {mfaEnabled
            ? 'Enabled — an authenticator app code is required when you sign in, except on devices you chose to trust.'
            : 'Scan a QR code with an authenticator app, such as Google Authenticator. After that, signing in needs your password and a code from the app.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div ref={stepContainerRef} aria-live="polite" className="flex flex-col gap-4">
          {step === 'status' && !mfaEnabled && (
            <Button onClick={() => setStep('enable-password')} className="w-fit bg-gold text-gold-foreground hover:bg-gold/85">
              Set up with QR code
            </Button>
          )}

          {step === 'status' && mfaEnabled && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setStep('regenerate-password')}>
                Regenerate backup codes
              </Button>
              <Button variant="outline" disabled={forget.isPending} onClick={() => forget.mutate()}>
                Forget trusted devices
              </Button>
              <Button variant="destructive" onClick={() => setStep('disable-password')}>
                Disable MFA
              </Button>
            </div>
          )}

          {step === 'enable-password' && (
            <form onSubmit={handleStartEnable} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mfa-password">Type your password to see the QR code</Label>
                <Input
                  id="mfa-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'mfa-enable-error' : undefined}
                />
              </div>
              {error && (
                <p id="mfa-enable-error" role="alert" className="text-sm text-error">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={isBusy} className="bg-gold text-gold-foreground hover:bg-gold/85">
                  {isBusy ? 'Please wait...' : 'Show QR code'}
                </Button>
                <Button type="button" variant="ghost" onClick={resetToStatus}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {step === 'setup-verify' && totpURI && backupCodes && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col items-center gap-2 rounded-lg border border-border bg-muted/40 p-4">
                <div role="img" aria-label="QR code for two-factor authenticator setup" className="rounded-md bg-white p-2">
                  <QRCodeCanvas value={totpURI} size={200} level="M" />
                </div>
                <p className="text-center text-xs text-text-secondary">
                  Scan with an authenticator app (Google Authenticator, Authy, 1Password...), or enter this key manually:
                </p>
                <code className="rounded bg-muted px-2 py-1 text-xs tracking-wider">{manualKey}</code>
              </div>

              <div className="flex flex-col gap-1.5">
                <p className="text-sm font-medium text-foreground">Backup codes</p>
                <p className="text-xs text-text-secondary">
                  Save these somewhere safe — each one lets you sign in once if you lose access to your authenticator app.
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-3 font-mono text-sm">
                  {backupCodes.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </div>
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => downloadBackupCodes(backupCodes)}>
                  Download codes
                </Button>
              </div>

              <form onSubmit={handleConfirmSetup} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="mfa-verify-code">Enter the 6-digit code to confirm</Label>
                  <Input
                    id="mfa-verify-code"
                    autoFocus
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    aria-invalid={!!error}
                    aria-describedby={error ? 'mfa-verify-error' : undefined}
                  />
                </div>
                {error && (
                  <p id="mfa-verify-error" role="alert" className="text-sm text-error">
                    {error}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button type="submit" disabled={isBusy} className="bg-gold text-gold-foreground hover:bg-gold/85">
                    {isBusy ? 'Verifying...' : 'Verify and enable'}
                  </Button>
                  <Button type="button" variant="ghost" onClick={resetToStatus}>
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          )}

          {step === 'disable-password' && (
            <form onSubmit={handleDisable} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mfa-disable-password">Confirm your password to disable MFA</Label>
                <Input
                  id="mfa-disable-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'mfa-disable-error' : undefined}
                />
              </div>
              {error && (
                <p id="mfa-disable-error" role="alert" className="text-sm text-error">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={isBusy} variant="destructive">
                  {isBusy ? 'Disabling...' : 'Disable MFA'}
                </Button>
                <Button type="button" variant="ghost" onClick={resetToStatus}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {step === 'regenerate-password' && (
            <form onSubmit={handleRegenerate} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mfa-regen-password">Confirm your password</Label>
                <Input
                  id="mfa-regen-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'mfa-regen-error' : undefined}
                />
              </div>
              <p className="text-xs text-text-secondary">This replaces all of your existing backup codes — old ones stop working.</p>
              {error && (
                <p id="mfa-regen-error" role="alert" className="text-sm text-error">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={isBusy} className="bg-gold text-gold-foreground hover:bg-gold/85">
                  {isBusy ? 'Generating...' : 'Regenerate codes'}
                </Button>
                <Button type="button" variant="ghost" onClick={resetToStatus}>
                  Cancel
                </Button>
              </div>
            </form>
          )}

          {step === 'show-new-codes' && backupCodes && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-3 font-mono text-sm">
                {backupCodes.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => downloadBackupCodes(backupCodes)}>
                  Download codes
                </Button>
                <Button type="button" onClick={resetToStatus} className="bg-gold text-gold-foreground hover:bg-gold/85">
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
