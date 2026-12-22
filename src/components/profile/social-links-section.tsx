'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { SOCIAL_PLATFORM_VALUES } from '@/server/db/schema/enums';
import { SOCIAL_PLATFORM_CONFIG, type SocialPlatform } from '@/lib/social-links';
import { SocialIcon } from '@/components/directory/social-icons';

type SocialLinksTarget = { type: 'member'; memberId: string } | { type: 'business'; businessId: string };

function mutationTargetInput(target: SocialLinksTarget) {
  return target.type === 'member' ? ({ target: 'member' } as const) : ({ target: 'business', businessId: target.businessId } as const);
}

// Registration Phase 6.4 — shared by /profile (member's own links) and
// /business-settings (per-business links), same "one component, two
// targets" shape as CoverImageSection (Phase 6.2). Unlike CoverImageSection,
// this component owns its own `getSocialLinks` query (needs a concrete
// `memberId`/`businessId` either way, since it's a list, not a single
// piped-in field) rather than receiving the list as a prop.
export function SocialLinksSection({ target, onSaved }: { target: SocialLinksTarget; onSaved?: () => void }) {
  const utils = trpc.useUtils();
  const queryInput = target.type === 'member' ? { memberId: target.memberId } : { businessId: target.businessId };
  const { data: links, isLoading } = trpc.profile.getSocialLinks.useQuery(queryInput);

  const invalidate = () => {
    utils.profile.getSocialLinks.invalidate(queryInput);
    onSaved?.();
  };

  const addLink = trpc.profile.addSocialLink.useMutation({ onSuccess: invalidate });
  const removeLink = trpc.profile.removeSocialLink.useMutation({ onSuccess: invalidate });

  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [profileUrl, setProfileUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onAdd = async () => {
    setError(null);
    if (!profileUrl.trim()) {
      setError('Enter a URL.');
      return;
    }
    try {
      await addLink.mutateAsync({ ...mutationTargetInput(target), platform, profileUrl: profileUrl.trim() });
      setProfileUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add that link.');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-foreground">Social media</p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Label htmlFor="socialPlatform" className="sr-only">
          Platform
        </Label>
        <Select value={platform} onValueChange={(v) => setPlatform((v as SocialPlatform) || 'instagram')}>
          <SelectTrigger id="socialPlatform" className="w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SOCIAL_PLATFORM_VALUES.map((p) => (
              <SelectItem key={p} value={p}>
                {SOCIAL_PLATFORM_CONFIG[p].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label htmlFor="socialProfileUrl" className="sr-only">
          Profile URL
        </Label>
        <Input
          id="socialProfileUrl"
          value={profileUrl}
          onChange={(e) => setProfileUrl(e.target.value)}
          placeholder={SOCIAL_PLATFORM_CONFIG[platform].example}
          aria-describedby={error ? 'socialLinkError' : undefined}
          className="flex-1"
        />
        <Button type="button" disabled={addLink.isPending} onClick={onAdd} className="bg-gold text-gold-foreground hover:bg-gold/85">
          {addLink.isPending ? 'Adding...' : 'Add'}
        </Button>
      </div>
      <p className="text-xs text-text-secondary">e.g. {SOCIAL_PLATFORM_CONFIG[platform].example}</p>
      {error && (
        <p id="socialLinkError" role="alert" className="text-sm text-error">
          {error}
        </p>
      )}

      {isLoading ? (
        <Skeleton className="h-10 rounded-lg" />
      ) : links && links.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {links.map((link) => (
            <li key={link.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <SocialIcon platform={link.platform} className="size-4 shrink-0 text-gold" />
                <a href={link.profileUrl} target="_blank" rel="noopener noreferrer" className="truncate text-sm text-foreground hover:underline">
                  {link.profileUrl}
                </a>
              </div>
              <button
                type="button"
                onClick={() => removeLink.mutate({ id: link.id })}
                disabled={removeLink.isPending}
                aria-label={`Remove ${SOCIAL_PLATFORM_CONFIG[link.platform].label} link`}
                className="shrink-0 text-text-secondary hover:text-error"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-text-secondary">No social links added yet.</p>
      )}
    </div>
  );
}
