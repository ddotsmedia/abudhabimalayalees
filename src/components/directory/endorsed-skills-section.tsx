'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Award, ThumbsUp, UserRound } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type Endorser = { name: string; photo: string | null; link: string };

// Engagement Phase 5, re-prompted — Feature 2. `memberSkillNames` is the
// endorsed member's own skill list (already fetched server-side by the
// parent page for the plain skill-tag display right above this section)
// — reused here rather than a second query, so the "endorse a skill"
// dropdown only ever offers a real skill this member has actually listed
// (task's own "Validate: skill in endorsed_member.skills[]").
//
// The task's own UI spec is internally inconsistent about who sees a
// remove/revoke action (its "If owner" bullet list includes "Remove
// button on hover -> revoke," but an owner can never endorse their own
// skill — endorseSkill's own CHECK constraint forbids it — so an owner
// has no endorsement of their own to revoke in the first place). Built
// against the backend's actual, consistent semantics instead: only the
// visitor who gave an endorsement can revoke it, surfaced via the same
// "Endorse a Skill" picker toggling to "Remove endorsement" once
// `endorseSkill` reports it's already endorsed — not a per-row button
// any visitor would see regardless of whether they endorsed anything.
export function EndorsedSkillsSection({ memberId, isOwnProfile, memberSkillNames }: { memberId: string; isOwnProfile: boolean; memberSkillNames: string[] }) {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.members.getSkillEndorsements.useQuery({ memberId });
  const [selectedSkillModal, setSelectedSkillModal] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedSkill, setPickedSkill] = useState<string>('');
  const [alreadyEndorsed, setAlreadyEndorsed] = useState(false);

  const invalidate = () => utils.members.getSkillEndorsements.invalidate({ memberId });

  const endorse = trpc.members.endorseSkill.useMutation({
    onSuccess: (result) => {
      invalidate();
      if (result.message === 'Already endorsed') setAlreadyEndorsed(true);
      else setPickerOpen(false);
    },
  });
  const revoke = trpc.members.revokeEndorsement.useMutation({
    onSuccess: () => {
      invalidate();
      setPickerOpen(false);
      setAlreadyEndorsed(false);
    },
  });

  if (isLoading) return null;
  const endorsedSkills = data?.endorsedSkills ?? [];
  if (endorsedSkills.length === 0 && !isOwnProfile) return null;

  const modalData = endorsedSkills.find((s) => s.skill === selectedSkillModal);
  const modalEndorsers: Endorser[] = (modalData as unknown as { endorsers: Endorser[] } | undefined)?.endorsers ?? [];

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <h2 className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        <Award className="size-4 text-gold" /> Endorsed Skills
      </h2>

      {endorsedSkills.length === 0 ? (
        <p className="text-xs text-text-secondary">No skills endorsed yet.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {endorsedSkills.map((s) => (
            <button key={s.skill} type="button" onClick={() => setSelectedSkillModal(s.skill)} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-left">
              <span className="truncate rounded-full bg-gold/10 px-2 py-0.5 text-xs font-medium text-gold-text">{s.skill}</span>
              <div className="flex -space-x-1.5">
                {s.endorsers.slice(0, 3).map((e, i) => (
                  <div key={i} className="relative flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-card bg-background text-text-secondary" title={e.name}>
                    {e.photo ? <Image src={e.photo} alt={e.name} fill sizes="20px" className="object-cover" /> : <UserRound className="size-3" />}
                  </div>
                ))}
              </div>
              <span className="shrink-0 text-xs text-text-secondary">{s.endorserCount}</span>
            </button>
          ))}
        </div>
      )}

      {!isOwnProfile && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="w-fit"
          onClick={() => {
            setAlreadyEndorsed(false);
            setPickedSkill('');
            setPickerOpen(true);
          }}
        >
          <ThumbsUp className="size-3.5" /> Endorse Skills
        </Button>
      )}

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        {pickerOpen && (
          <DialogContent className="w-[90vw] max-w-sm rounded-xl bg-card p-6">
            <DialogTitle>Endorse a Skill</DialogTitle>
            <div className="mt-4 flex flex-col gap-3">
              <Select
                value={pickedSkill}
                onValueChange={(v) => {
                  if (!v) return;
                  setPickedSkill(v);
                  setAlreadyEndorsed(false);
                }}
              >
                <SelectTrigger aria-label="Choose a skill">
                  <SelectValue placeholder="Choose a skill" />
                </SelectTrigger>
                <SelectContent>
                  {memberSkillNames.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {endorse.error && <p className="text-sm text-error">{endorse.error.message}</p>}
              {revoke.error && <p className="text-sm text-error">{revoke.error.message}</p>}
              {alreadyEndorsed ? (
                <Button type="button" variant="destructive" disabled={revoke.isPending} onClick={() => revoke.mutate({ skill: pickedSkill, endorsedMemberId: memberId })}>
                  Remove endorsement
                </Button>
              ) : (
                <Button type="button" disabled={!pickedSkill || endorse.isPending} onClick={() => endorse.mutate({ endorsedMemberId: memberId, skill: pickedSkill })} className="bg-gold text-gold-foreground hover:bg-gold/85">
                  Endorse
                </Button>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!selectedSkillModal} onOpenChange={(open) => !open && setSelectedSkillModal(null)}>
        {selectedSkillModal && (
          <DialogContent className="max-h-[80vh] w-[90vw] max-w-sm overflow-y-auto rounded-xl bg-card p-6">
            <DialogTitle>{selectedSkillModal}</DialogTitle>
            <p className="mt-1 text-sm text-text-secondary">Endorsed by {modalData?.endorserCount ?? 0} professionals</p>
            <div className="mt-4 flex flex-col gap-3">
              {modalEndorsers.map((e, i) => (
                <Link key={i} href={e.link} className="flex items-center gap-3 rounded-lg border border-border p-2 hover:bg-background">
                  <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gold/10 text-gold">
                    {e.photo ? <Image src={e.photo} alt={e.name} fill sizes="36px" className="object-cover" /> : <UserRound className="size-4" />}
                  </div>
                  <span className="text-sm font-medium text-foreground">{e.name}</span>
                </Link>
              ))}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
