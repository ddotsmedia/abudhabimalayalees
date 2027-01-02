import { getSetting } from '@/lib/settings';

export const NOTICE_BAR_KEY = 'site_config:notice_bar';
export type NoticeBarValue = { on: boolean; text: string; link: string };
const EMPTY: NoticeBarValue = { on: false, text: '', link: '' };

/** A problem here must never take a page down, so it just shows no bar. */
export async function readNoticeBar(): Promise<NoticeBarValue> {
  try {
    return { ...EMPTY, ...JSON.parse((await getSetting(NOTICE_BAR_KEY)) ?? '{}') };
  } catch {
    return EMPTY;
  }
}
