'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { authClient } from '@/lib/auth-client';
import { AuthCard } from '@/components/auth/auth-card';
import { SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import type { SocialProvider } from '@/lib/social-providers';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginForm({ providers, redirectTo, initialError }: { providers: SocialProvider[]; redirectTo: string; initialError: string | null }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(initialError);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>();

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(issue.path[0] as keyof LoginValues, { message: issue.message });
      }
      return;
    }

    const { data, error } = await authClient.signIn.email(parsed.data);
    if (error) {
      setFormError(error.message ?? 'Could not sign in. Check your credentials.');
      return;
    }
    // Registration Phase 1.4: a hard redirect to /login/2fa is already in
    // flight (auth-client.ts's onTwoFactorRedirect) — don't also navigate
    // to '/' underneath it.
    if (data && 'twoFactorRedirect' in data && data.twoFactorRedirect) {
      return;
    }
    router.push(redirectTo);
    router.refresh();
  });

  return (
    <AuthCard title="Welcome back" description="Sign in to your Abudhabi Malayalees account.">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-xs text-gold-text hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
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
        {formError && (
          <p role="alert" className="text-sm text-error">
            {formError}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full bg-gold text-gold-foreground hover:bg-gold/85">
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
      <SocialAuthButtons mode="signin" providers={providers} callbackURL={redirectTo} />
      <p className="text-center text-sm text-text-secondary">
        Don&apos;t have an account?{' '}
        <Link href="/register" className="font-medium text-gold-text hover:underline">
          Register
        </Link>
      </p>
    </AuthCard>
  );
}
