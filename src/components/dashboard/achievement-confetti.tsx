'use client';

import { useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';

const STORAGE_KEY = 'adm-achievement-count-seen';
const COLORS = ['#c9a13b', '#22c55e', '#3b82f6', '#ef4444', '#a855f7'];
const PARTICLE_COUNT = 60;

// Task's own "Confetti animation when achievement earned (on first
// dashboard visit after unlock)." No `seen`/`acknowledged` column exists
// on achievement_milestones (task's own schema doesn't have one) — this
// tracks "have I already celebrated N achievements" in localStorage
// instead, the same class of client-only, no-schema-change tracking this
// codebase already uses for the career-path action-plan checklist.
// Fires by directly manipulating the DOM inside the effect (no React
// state involved) — this codebase's eslint config rejects `setState`
// calls inside effects (react-hooks/set-state-in-effect, hit repeatedly
// by LocaleProvider/dark-mode/the career-path checklist before this),
// and an animation trigger has no state to synchronize back into React
// anyway.
function fireConfettiBurst() {
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;';
  document.body.appendChild(container);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const particle = document.createElement('div');
    const left = Math.random() * 100;
    const duration = 2.5 + Math.random() * 1.5;
    const delay = Math.random() * 0.3;
    const size = 6 + Math.random() * 6;
    const color = COLORS[i % COLORS.length];
    particle.style.cssText = `position:absolute;top:-10px;left:${left}vw;width:${size}px;height:${size}px;background:${color};border-radius:${Math.random() > 0.5 ? '50%' : '2px'};opacity:0.9;animation:adm-confetti-fall ${duration}s ${delay}s ease-in forwards;`;
    container.appendChild(particle);
  }

  if (!document.getElementById('adm-confetti-keyframes')) {
    const style = document.createElement('style');
    style.id = 'adm-confetti-keyframes';
    style.textContent = `@keyframes adm-confetti-fall { to { transform: translateY(105vh) rotate(360deg); opacity: 0.2; } }`;
    document.head.appendChild(style);
  }

  setTimeout(() => container.remove(), 4500);
}

export function AchievementConfetti() {
  const { data } = trpc.members.getAchievementCount.useQuery({});

  useEffect(() => {
    if (!data) return;
    const seen = Number(window.localStorage.getItem(STORAGE_KEY) ?? '0');
    if (data.total > seen) {
      fireConfettiBurst();
      window.localStorage.setItem(STORAGE_KEY, String(data.total));
    }
  }, [data]);

  return null;
}
