/** 12 -> "ADM-00012" */
export const formatMemberNo = (n: number) => `ADM-${String(n).padStart(5, '0')}`;

/** Accepts "ADM-00012", "adm 12" or "12". Returns null for anything else. */
export function parseMemberNo(raw: string): number | null {
  const m = /^(?:ADM)?[\s-]*0*([1-9]\d{0,8})$/i.exec(raw.trim());
  return m ? Number(m[1]) : null;
}

/** Carries the new number from the group form to the card form in the same browser tab only. */
export const MEMBER_STORAGE_KEY = 'adm-new-member';
