// ─── Activity Chart ───────────────────────────────────────────────────────────
// Two series in one monochrome plot: opportunities found (solid) against those
// saved (dashed). Line style rather than hue separates them.

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { mockActivityData } from '@/data/mockStats';

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line-strong bg-elevated px-3.5 py-2.5 shadow-xl shadow-black/50">
      <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-slate uppercase">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-[12px] text-chalk">
          {entry.name === 'opportunities' ? 'Found' : 'Saved'}
          <span className="ml-2 font-mono tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

const AXIS_TICK = { fill: 'var(--color-faint)', fontSize: 10, fontFamily: 'var(--font-mono)' };

export function ActivityChart() {
  return (
    <ResponsiveContainer width="100%" height={190}>
      <AreaChart data={mockActivityData} margin={{ top: 8, right: 4, left: -26, bottom: 0 }}>
        <defs>
          <linearGradient id="foundFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-chalk)" stopOpacity={0.18} />
            <stop offset="100%" stopColor="var(--color-chalk)" stopOpacity={0} />
          </linearGradient>
        </defs>

        <XAxis dataKey="date" tick={AXIS_TICK} axisLine={false} tickLine={false} />
        <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={34} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--color-line-strong)' }} />

        <Area
          type="monotone"
          dataKey="opportunities"
          stroke="var(--color-chalk)"
          strokeWidth={1.5}
          fill="url(#foundFill)"
        />
        <Area
          type="monotone"
          dataKey="saved"
          stroke="var(--color-slate)"
          strokeWidth={1.5}
          strokeDasharray="3 3"
          fill="none"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
