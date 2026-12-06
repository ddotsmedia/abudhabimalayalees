'use client';

import { createContext, useContext } from 'react';

export type UiVersion = 'v1' | 'v2';
const Ctx = createContext<UiVersion>('v1');

export function UiVersionProvider({ value, children }: { value: UiVersion; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useUiVersion = () => useContext(Ctx);
