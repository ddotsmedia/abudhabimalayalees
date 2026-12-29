import { getSetting } from '@/lib/settings';

export const GROUP_INVITE_KEY = 'site_config:group_invite_url';
// Owner's group link, 2026-12-24. An admin can replace it in Settings, for example when the group is full.
const DEFAULT_INVITE = 'https://chat.whatsapp.com/EhQWKqNGhXuGFOepBwhuge';

/** The code part only: links copied from WhatsApp carry tracking after "?". Null when it is not a group or channel link. */
export function cleanInvite(raw: string | null | undefined): string | null {
  return /^https:\/\/(?:chat\.whatsapp\.com\/(?:invite\/)?|(?:www\.)?whatsapp\.com\/channel\/)[\w-]{10,60}/.exec(raw?.trim() ?? '')?.[0] ?? null;
}

/** Shown after registering, and behind the public button at the top of every page (/api/whatsapp-group). */
export async function getGroupInvite(): Promise<string> {
  return cleanInvite(await getSetting(GROUP_INVITE_KEY).catch(() => null)) ?? DEFAULT_INVITE;
}
