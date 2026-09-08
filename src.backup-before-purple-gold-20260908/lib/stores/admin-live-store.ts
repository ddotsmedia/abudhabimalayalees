import { create } from 'zustand';

// Live Analytics (SSE) — narrow, transient connection-status flag only
// (same "deliberately narrow, no committed data lives here" posture as
// this app's other zustand store, registration-wizard-store.ts). Read
// by AdminDashboardOverview to render the "Live" badge; written by
// useAdminLive, the single component that actually owns the
// EventSource connection (mounted once in the admin layout) — this
// store exists so that connection status without opening a second SSE
// connection just to read it.
type AdminLiveState = {
  connected: boolean;
  setConnected: (connected: boolean) => void;
};

export const useAdminLiveStore = create<AdminLiveState>((set) => ({
  connected: false,
  setConnected: (connected) => set({ connected }),
}));
