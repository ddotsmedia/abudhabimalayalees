'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { STRENGTH_WEIGHTS } from '@/lib/profile-strength';
import type { ProfileStrengthBreakdown } from '@/server/db/schema';

// Profile Enhancement Phase 1.4 task 4 — 6 fixed categorical slots
// (dataviz skill's default validated palette, first 6 of 8), assigned
// in FIXED order to the 6 breakdown categories, never cycled/reordered.
// Both light and dark rows validated with the skill's
// `validate_palette.js` (adjacent pairlist, this chart's own 6-slice
// ring): all hard gates PASS in both modes; light mode carries a
// contrast WARN on 3 of the 6 hues below 3:1 against the light chart
// surface, which is why this chart always ships a visible legend +
// tooltip (the "relief" the palette doc requires) rather than
// color-alone identity. Incomplete (0-point) categories render in a
// muted gray (this app's own `--text-secondary`-family token, not an
// 8th categorical hue) so "earned vs. not" reads before a viewer even
// checks the legend.
const CATEGORY_COLORS: Record<keyof ProfileStrengthBreakdown, { light: string; dark: string }> = {
  photo: { light: '#2a78d6', dark: '#3987e5' },
  bio: { light: '#eb6834', dark: '#d95926' },
  skills: { light: '#1baf7a', dark: '#199e70' },
  education: { light: '#eda100', dark: '#c98500' },
  experience: { light: '#e87ba4', dark: '#d55181' },
  social: { light: '#008300', dark: '#008300' },
};
const MUTED_COLOR = { light: '#c3c2b7', dark: '#383835' };

const CATEGORY_LABELS: Record<keyof ProfileStrengthBreakdown, string> = {
  photo: 'Photo',
  bio: 'Bio',
  skills: 'Skills',
  education: 'Education',
  experience: 'Experience',
  social: 'Social links',
};

const noopSubscribe = () => () => {};

export function ProfileStrengthPieChart({ breakdown }: { breakdown: ProfileStrengthBreakdown }) {
  const { resolvedTheme } = useTheme();
  // Same hydration-safe "mounted" gate as ThemeToggle (Registration
  // Phase 8.3) — this repo's eslint-hooks config rules out a
  // useEffect+setState version of this same guard.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const mode = mounted && resolvedTheme === 'dark' ? 'dark' : 'light';

  const keys = Object.keys(STRENGTH_WEIGHTS) as Array<keyof ProfileStrengthBreakdown>;
  const data = keys.map((key) => {
    const earned = breakdown[key] > 0;
    return {
      key,
      name: CATEGORY_LABELS[key],
      value: STRENGTH_WEIGHTS[key],
      earned,
      points: breakdown[key],
      maxPoints: STRENGTH_WEIGHTS[key],
      color: earned ? CATEGORY_COLORS[key][mode] : MUTED_COLOR[mode],
    };
  });

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2} strokeWidth={2} stroke="var(--card, #fff)">
            {data.map((d) => (
              <Cell key={d.key} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(_value, _name, item) => {
              const d = item.payload as (typeof data)[number];
              return [`${d.points}/${d.maxPoints} pts — ${d.earned ? 'earned' : 'not yet'}`, d.name];
            }}
          />
          <Legend
            formatter={(value, entry) => {
              const d = (entry as { payload?: (typeof data)[number] }).payload;
              return `${value}${d ? ` (${d.points}/${d.maxPoints})` : ''}`;
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
