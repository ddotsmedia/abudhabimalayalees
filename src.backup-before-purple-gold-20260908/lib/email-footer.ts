import { signUnsubscribeToken } from '@/lib/unsubscribe-token';

// Extracted from Registration Phase 8.5's email-campaigns.ts now that
// Profile Enhancement Phase 1.3's own weekly email needs the exact same
// app-URL/unsubscribe-footer helpers — same "shared once a second real
// consumer exists" reasoning as skill-proficiency.ts's own extraction.
export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? 'https://abudhabimalayalees.com';
}

export function unsubscribeFooter(userId: string): string {
  const token = signUnsubscribeToken(userId);
  const url = `${appUrl()}/api/unsubscribe?token=${encodeURIComponent(token)}`;
  return `<p style="color:#888888;font-size:12px;margin-top:24px">Don't want these emails? <a href="${url}">Unsubscribe</a>.</p>`;
}
