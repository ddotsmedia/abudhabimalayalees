/** 12 -> "ADM-00012" */
export const formatMemberNo = (n: number) => `ADM-${String(n).padStart(5, '0')}`;

/** Accepts "ADM-00012", "adm 12" or "12". Returns null for anything else. */
export function parseMemberNo(raw: string): number | null {
  const m = /^(?:ADM)?[\s-]*0*([1-9]\d{0,8})$/i.exec(raw.trim());
  return m ? Number(m[1]) : null;
}

const MEMBER_STORAGE_KEY = 'adm-new-member';

/** Kept on the person's own device so the card form is filled in on a later visit too. Cleared on sign out. */
export function rememberMember(memberNo: number, whatsappNumber: string) {
  try {
    localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify({ memberNo, whatsappNumber }));
  } catch {
    // Storage can be blocked; the person then types the number.
  }
}

export function recallMember(): { memberNo: number; whatsappNumber: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(MEMBER_STORAGE_KEY) ?? 'null') as Record<string, unknown> | null;
    return typeof v?.memberNo === 'number' && typeof v.whatsappNumber === 'string' ? { memberNo: v.memberNo, whatsappNumber: v.whatsappNumber } : null;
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
