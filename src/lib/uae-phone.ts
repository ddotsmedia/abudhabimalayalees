// UAE mobile normalisation: 05XXXXXXXX, 5XXXXXXXX, +9715XXXXXXXX, 009715XXXXXXXX -> +9715XXXXXXXX
export function normalizeUaeMobile(input: string): string | null {
  let d = input.replace(/[\s\-().]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '971' + d.slice(1);
  else if (d.startsWith('5')) d = '971' + d;
  return /^9715\d{8}$/.test(d) ? `+${d}` : null;
}
export const MOBILE_ERROR = 'Enter a UAE mobile number, e.g. 050 123 4567 or +971 50 123 4567.';
