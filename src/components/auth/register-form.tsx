'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { authClient } from '@/lib/auth-client';
import { AuthCard } from '@/components/auth/auth-card';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const registerSchema = z.object({
  name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type RegisterValues = z.infer<typeof registerSchema>;

// Registration Phase 8.4 task 3 — `NEXT_PUBLIC_*` is inlined into the
// client bundle at build time; empty/unset until the user provisions a
// real hCaptcha site (see BLOCKERS.md), in which case the widget below
// never renders and isn't required to submit — same "inert until
// configured" posture as Phase 7.2's Google Places integration.
const HCAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_HCAPTCHA_SITE_KEY;

// SEO Phase 6.1 task 4 — was a static top-level import, so
// `@hcaptcha/react-hcaptcha`'s JS shipped in this form's own chunk even
// in this app's real current environment where the site key is unset
// and the widget never renders at all. `ssr: false` since hCaptcha's
// widget is a client-only iframe/script with no server-rendered output
// anyway (same reasoning Optimization Phase 5's own `ClassifiedsMap`/
// `SellerAnalyticsSection` dynamic imports used).
const HCaptcha = dynamic(() => import('@hcaptcha/react-hcaptcha'), { ssr: false });

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // Registration Phase 8.4 — remounting the widget via a `key` bump
  // (rather than an imperative `ref.resetCaptcha()` call) avoids reading
  // a ref inside the async submit callback altogether, which this repo's
  // eslint-hooks config (`react-hooks/refs`) flags for any ref touched
  // inside a callback passed to an external function like react-hook-
  // form's `handleSubmit` — same reasoning as Phase 8.1/8.3's own
  // ref/effect workarounds.
  const [captchaKey, setCaptchaKey] = useState(0);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>();

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(issue.path[0] as keyof RegisterValues, { message: issue.message });
      }
      return;
    }

    // Registration Phase 8.4 task 2 — Better Auth's own `captcha` plugin
    // (src/lib/auth.ts) verifies this server-side; it reads the token
    // from an `x-captcha-response` header, not a body field, per the
    // plugin's own documented contract.
    const { error } = await authClient.signUp.email(parsed.data, captchaToken ? { headers: { 'x-captcha-response': captchaToken } } : undefined);
    if (error) {
      setFormError(error.message ?? 'Could not create your account.');
      setCaptchaToken(null);
      setCaptchaKey((k) => k + 1);
      return;
    }
    // A verification OTP is already on its way (auth.ts's
    // `sendVerificationOnSignUp`) — send the user straight to the code
    // entry page rather than the dashboard.
    router.push(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
  });

  return (
    <AuthCard title="Join the community" description="Create your Abu Dhabi Malayalees account.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p id="name-error" role="alert" className="text-xs text-error">
              {errors.name.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email')}
          />
          {errors.email && (
            <p id="email-error" role="alert" className="text-xs text-error">
              {errors.email.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password')}
          />
          {errors.password && (
            <p id="password-error" role="alert" className="text-xs text-error">
              {errors.password.message}
            </p>
          )}
        </div>
        {HCAPTCHA_SITE_KEY && (
          <HCaptcha key={captchaKey} sitekey={HCAPTCHA_SITE_KEY} onVerify={setCaptchaToken} onExpire={() => setCaptchaToken(null)} />
        )}
        {formError && (
          <p role="alert" className="text-sm text-error">
            {formError}
          </p>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || (!!HCAPTCHA_SITE_KEY && !captchaToken)}
          className="w-full bg-gold text-gold-foreground hover:bg-gold/85 disabled:opacity-50"
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
      <SocialAuthButtons mode="signup" />
      <p className="text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-gold-text hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
