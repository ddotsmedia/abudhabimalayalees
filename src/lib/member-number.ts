/** 12 -> "ADM-00012" */
export const formatMemberNo = (n: number) => `ADM-${String(n).padStart(5, '0')}`;

/** Accepts "ADM-00012", "adm 12" or "12". Returns null for anything else. */
export function parseMemberNo(raw: string): number | null {
  const m = /^(?:ADM)?[\s-]*0*([1-9]\d{0,8})$/i.exec(raw.trim());
  return m ? Number(m[1]) : null;
}

const MEMBER_STORAGE_KEY = 'adm-new-member';

/** Kept on the person's own device so the card form is filled in on a later visit too. Cleared on sign out. */
export function rememberMember(memberNo: number, whatsappNumber: string, editToken?: string) {
  try {
    // Registering again gives no new edit key: keep the one this device already has for the same member.
    const before = recallMember();
    const key = editToken ?? (before?.memberNo === memberNo ? before.editToken : undefined);
    localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify({ memberNo, whatsappNumber, editToken: key }));
  } catch {
    // Storage can be blocked; the person then types the number.
  }
}

export function recallMember(): { memberNo: number; whatsappNumber: string; editToken?: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(MEMBER_STORAGE_KEY) ?? 'null') as Record<string, unknown> | null;
    return typeof v?.memberNo === 'number' && typeof v.whatsappNumber === 'string' ? { memberNo: v.memberNo, whatsappNumber: v.whatsappNumber, editToken: typeof v.editToken === 'string' ? v.editToken : undefined } : null;
  } catch {
    return null;
  }
}

export function forgetMember() {
  try {
    localStorage.removeItem(MEMBER_STORAGE_KEY);
  } catch {
    // Nothing stored.
  }
}
