export type UiVersion = 'v1' | 'v2';

/** Everyone sees the new design; the old one is retired (owner decision, 2026-12-23). No cookie, setting or env can change it. */
export async function getUiVersion(): Promise<UiVersion> {
  return 'v2';
}
