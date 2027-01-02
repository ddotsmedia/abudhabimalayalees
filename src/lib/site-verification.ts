/** Admins paste either the whole <meta …> tag or only the code. Returns the code, or null when it is not one. */
export function verificationCode(raw: string | null | undefined): string | null {
  const value = raw?.trim() ?? '';
  const code = /content\s*=\s*["']([^"']+)["']/i.exec(value)?.[1] ?? value;
  return /^[\w-]{10,100}$/.test(code) ? code : null;
}
