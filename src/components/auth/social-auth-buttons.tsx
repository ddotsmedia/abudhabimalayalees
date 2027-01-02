'use client';

import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import type { SocialProvider as Provider } from '@/lib/social-providers';


const PROVIDERS: { id: Provider; label: string; icon: React.ReactNode }[] = [
  {
    id: 'google',
    label: 'Google',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.55-5.17 3.55-8.66Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
        />
        <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.27a12 12 0 0 0 0 10.8l4-3.11Z" />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.94 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4 3.11C6.22 6.86 8.87 4.75 12 4.75Z"
        />
      </svg>
    ),
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="#0A66C2">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.03-1.85-3.03-1.85 0-2.14 1.45-2.14 2.94v5.66H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z" />
      </svg>
    ),
  },
  {
    id: 'apple',
    label: 'Apple',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M16.36 1.43c0 1.14-.42 2.2-1.16 3.02-.83.93-2.14 1.63-3.27 1.54-.15-1.12.42-2.29 1.14-3.05.83-.9 2.24-1.58 3.29-1.51Zm3.16 16.05c-.44 1-.97 1.94-1.7 2.83-.98 1.2-2 2.4-3.58 2.42-1.53.03-2.03-.9-3.78-.9-1.75 0-2.31.87-3.76.93-1.52.06-2.68-1.29-3.67-2.48-2-2.44-3.54-6.9-1.48-9.92 1.02-1.5 2.85-2.44 4.72-2.47 1.48-.03 2.87.99 3.78.99.9 0 2.6-1.23 4.39-1.05.75.03 2.84.3 4.19 2.28-.11.07-2.5 1.46-2.47 4.35.03 3.46 3.03 4.61 3.36 4.02Z" />
      </svg>
    ),
  },
];

export function SocialAuthButtons({ mode, providers, callbackURL = '/' }: { mode: 'signin' | 'signup'; providers: Provider[]; callbackURL?: string }) {
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async (provider: Provider) => {
    setError(null);
    setPending(provider);
    const { error: signInError } = await authClient.signIn.social({
      provider,
      callbackURL,
      errorCallbackURL: '/login',
      newUserCallbackURL: '/complete-profile',
    });
    if (signInError) {
      setError(signInError.message ?? `Could not ${mode === 'signup' ? 'sign up' : 'sign in'} with ${provider}.`);
      setPending(null);
    }
    // On success Better Auth redirects the browser to the provider — no
    // further local state update needed, the page is navigating away.
  };

  if (providers.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-text-secondary">Or continue with</span>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="flex flex-col gap-2">
        {PROVIDERS.filter(({ id }) => providers.includes(id)).map(({ id, label, icon }) => (
          <Button
            key={id}
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => handleClick(id)}
            className="w-full justify-center gap-2"
          >
            <span className="size-4 shrink-0">{icon}</span>
            {pending === id ? 'Redirecting…' : `${mode === 'signup' ? 'Sign up' : 'Sign in'} with ${label}`}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
