// ─── Stats Card ───────────────────────────────────────────────────────────────

import React from 'react';
import { cn } from '@/lib/utils';

interface StatsCardProps {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  hint?: string;
  className?: string;
}

export function StatsCard({ label, value, icon, hint, className }: StatsCardProps) {
  return (
    <div className={cn('bg-panel px-6 py-7 transition-colors hover:bg-raised', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[10px] tracking-[0.16em] text-slate uppercase">{label}</p>
        {icon && <span className="shrink-0 text-faint">{icon}</span>}
      </div>
      <p className="mt-5 font-display text-[2.4rem] leading-none font-semibold tracking-[-0.04em] text-chalk tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-2.5 text-[12px] text-slate">{hint}</p>}
    </div>
  );
}
