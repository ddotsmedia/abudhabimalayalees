'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PROFILE_VISIBILITY_VALUES } from '@/server/db/schema/enums';
import {
  canView,
  effectiveFieldTier,
  VISIBILITY_TIER_LABELS,
  type Relationship,
  type VisibilityField,
  type VisibilityRules,
  type VisibilityTier,
} from '@/lib/profile-visibility';

const HIDEABLE_FIELDS: { field: VisibilityField; label: string }[] = [
  { field: 'email', label: 'Email' },
  { field: 'phone', label: 'Phone' },
  { field: 'whatsapp', label: 'WhatsApp' },
  { field: 'location', label: 'Location (UAE area & Kerala district)' },
];

// task 3's "preview of what each level sees" — computed live from the
// current (unsaved) form state, not a fixed static description, so
// toggling a checkbox immediately shows its real effect.
function VisibilityPreview({ profileVisibility, rules }: { profileVisibility: VisibilityTier; rules: VisibilityRules }) {
  const previewRelationships: { relationship: Relationship; label: string }[] = [
    { relationship: 'anonymous', label: 'Signed-out visitors' },
    { relationship: 'member', label: 'Other signed-in members' },
  ];

  return (
    <div aria-live="polite" className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
      {!canView(profileVisibility, 'anonymous') && !canView(profileVisibility, 'member') && (
        <p className="text-text-secondary">Only you can view this profile.</p>
      )}
      {previewRelationships.map(({ relationship, label }) => {
        if (!canView(profileVisibility, relationship)) {
          return (
            <p key={relationship} className="text-text-secondary">
              <span className="font-medium text-foreground">{label}:</span> see &ldquo;this profile is{' '}
              {profileVisibility === 'private' ? 'private' : 'members only'}&rdquo;.
            </p>
          );
        }
        const visibleFields = HIDEABLE_FIELDS.filter(({ field }) => canView(effectiveFieldTier(rules, field), relationship)).map(
          ({ label: fieldLabel }) => fieldLabel
        );
        return (
          <p key={relationship} className="text-text-secondary">
            <span className="font-medium text-foreground">{label}:</span> see your name, photo, occupation, bio
            {visibleFields.length > 0 ? `, and ${visibleFields.join(', ')}` : ''}.
          </p>
        );
      })}
    </div>
  );
}

export function ProfileVisibilitySection() {
  const { data: profile, isLoading } = trpc.members.getOwnProfile.useQuery();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
        <Skeleton className="h-6 w-40 rounded" />
        <Skeleton className="h-10 rounded-lg" />
      </div>
    );
  }

  // No members row yet (Phase 2's "create on save" state, same as
  // ProfileForm) — nothing to set visibility on until the main profile
  // form creates one.
  if (!profile) return null;

  return <ProfileVisibilityFields profileVisibility={profile.profileVisibility} visibilityRules={profile.visibilityRules ?? {}} />;
}

function ProfileVisibilityFields({
  profileVisibility: initialVisibility,
  visibilityRules: initialRules,
}: {
  profileVisibility: VisibilityTier;
  visibilityRules: VisibilityRules;
}) {
  const utils = trpc.useUtils();
  const save = trpc.members.updateVisibility.useMutation({
    onSuccess: () => utils.members.getOwnProfile.invalidate(),
  });

  const [profileVisibility, setProfileVisibility] = useState<VisibilityTier>(initialVisibility);
  const [rules, setRules] = useState<VisibilityRules>(initialRules);
  const [saved, setSaved] = useState(false);

  const toggleField = (field: VisibilityField, hide: boolean) => {
    setSaved(false);
    setRules((prev) => {
      const next = { ...prev };
      if (hide) next[field] = 'private';
      else delete next[field];
      return next;
    });
  };

  const onSave = async () => {
    setSaved(false);
    await save.mutateAsync({ profileVisibility, visibilityRules: rules });
    setSaved(true);
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="font-heading text-lg font-semibold text-foreground">Profile visibility</h2>
        <p className="text-sm text-text-secondary">Control who can see your directory profile and its contact details.</p>
      </div>

      <div className="flex flex-col gap-1.5 sm:w-64">
        <Label htmlFor="profileVisibility">Who can view my profile</Label>
        <Select value={profileVisibility} onValueChange={(v) => setProfileVisibility(v as VisibilityTier)}>
          <SelectTrigger id="profileVisibility" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PROFILE_VISIBILITY_VALUES.map((tier) => (
              <SelectItem key={tier} value={tier}>
                {VISIBILITY_TIER_LABELS[tier]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm leading-none font-medium">Hide specific fields from anyone but me</legend>
        {HIDEABLE_FIELDS.map(({ field, label }) => (
          <div key={field} className="flex items-center gap-2">
            <Checkbox
              id={`hide-${field}`}
              checked={rules[field] === 'private'}
              onCheckedChange={(c) => toggleField(field, c === true)}
            />
            <Label htmlFor={`hide-${field}`} className="font-normal">
              {label}
            </Label>
          </div>
        ))}
      </fieldset>

      <VisibilityPreview profileVisibility={profileVisibility} rules={rules} />

      {saved && (
        <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" />
          Visibility settings saved.
        </p>
      )}

      <Button
        type="button"
        disabled={save.isPending}
        onClick={onSave}
        className="w-full bg-gold text-gold-foreground hover:bg-gold/85 sm:w-auto sm:self-start"
      >
        {save.isPending ? 'Saving...' : 'Save visibility settings'}
      </Button>
    </div>
  );
}
