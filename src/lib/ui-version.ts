import { cookies } from 'next/headers';
import { getSetting } from '@/lib/settings';

export type UiVersion = 'v1' | 'v2';
export const UI_COOKIE = 'ui_preview';
export const UI_SETTING_KEY = 'site_config:ui_version';

const isVersion = (v: string | null | undefined): v is UiVersion => v === 'v1' || v === 'v2';

// Priority: 1) ui_preview cookie  2) admin setting  3) env UI_VERSION  4) v1
export function resolveUiVersion(cookie: string | null | undefined, setting: string | null | undefined, env: string | null | undefined): UiVersion {
  if (isVersion(cookie)) return cookie;
  if (isVersion(setting)) return setting;
  if (isVersion(env)) return env;
  return 'v1';
}

export async function getUiVersion(): Promise<UiVersion> {
  const cookie = (await cookies()).get(UI_COOKIE)?.value;
  // the setting is only consulted when no valid cookie is present
  const setting = isVersion(cookie) ? null : await getSetting(UI_SETTING_KEY).catch(() => null);
  return resolveUiVersion(cookie, setting, process.env.UI_VERSION);
}
