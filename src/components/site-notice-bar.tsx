import Link from 'next/link';
import { readNoticeBar } from '@/lib/notice-bar';
import { langOf } from '@/lib/ask-topics';

const BOX = 'flex min-h-11 items-center justify-center px-4 py-2 text-center text-sm font-semibold break-words';

export async function SiteNoticeBar() {
  const { on, text, link } = await readNoticeBar();
  if (!on || !text) return null;
  return (
    <aside aria-label="Notice" data-testid="notice-bar" className="bg-[#f2b33d] text-[#1a1300]">
      {link ? <Link href={link} lang={langOf(text)} className={`${BOX} underline`}>{text}</Link> : <p lang={langOf(text)} className={BOX}>{text}</p>}
    </aside>
  );
}
