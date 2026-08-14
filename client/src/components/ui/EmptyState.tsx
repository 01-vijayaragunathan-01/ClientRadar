// ─── EmptyState ───────────────────────────────────────────────────────────────

import React from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-20 text-center',
        className
      )}
    >
      {icon && (
        <div className="mb-6 flex size-14 items-center justify-center rounded-2xl border border-line bg-raised text-slate">
          {icon}
        </div>
      )}
      <h3 className="font-display text-[17px] font-semibold tracking-tight text-chalk">{title}</h3>
      {description && (
        <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-slate">{description}</p>
      )}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
