import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin | Abu Dhabi Malayalees' };

// Placeholder — exists only so the role-gated layout has a reachable route
// to test against. No admin tooling built yet (see PROMPTS.md next steps).
export default function AdminPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <p className="text-text-secondary">Admin area — nothing here yet.</p>
    </main>
  );
}
