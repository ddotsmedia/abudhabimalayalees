'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const SERIES = [
  { key: 'group', label: 'Group members', color: '#1f4fd8' },
  { key: 'llh', label: 'LLH card', color: '#c98a12' },
] as const;

const short = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function RegistrationsChart({ data }: { data: { day: string; group: number; llh: number }[] }) {
  return (
    <>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-text-secondary">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
            {s.label}: <strong className="text-foreground">{data.reduce((sum, d) => sum + d[s.key], 0)}</strong>
          </li>
        ))}
      </ul>
      <div className="mt-4 h-60" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
            <CartesianGrid stroke="#e4e8f1" vertical={false} />
            <XAxis dataKey="day" tickFormatter={short} tick={{ fontSize: 12, fill: '#5b6478' }} tickLine={false} axisLine={{ stroke: '#cbd3e3' }} minTickGap={28} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5b6478' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: '#eef3ff' }} contentStyle={{ fontSize: 13, borderRadius: 10, borderColor: '#e4e8f1' }} labelFormatter={(d) => short(String(d))} />
            {SERIES.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={s.color} maxBarSize={22} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}
