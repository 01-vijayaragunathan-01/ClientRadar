// ─── Chip ─────────────────────────────────────────────────────────────────────
// Compact tag. Renders as a button when `onClick` is supplied so multi-select
// chip groups stay keyboard-operable.

import React from 'react';
import { cn } from '@/lib/utils';

interface ChipProps {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md';
}

const sizeStyles = {
  sm: 'px-2.5 py-1 text-[11px]',
  md: 'px-3 py-1.5 text-[12px]',
};

export function Chip({ children, active = false, onClick, className, size = 'md' }: ChipProps) {
  const styles = cn(
    'inline-flex select-none items-center gap-1.5 rounded-full border font-medium transition-colors duration-150',
    sizeStyles[size],
    active
      ? 'border-chalk bg-chalk text-ink'
      : 'border-line bg-elevated text-ash',
    onClick && !active && 'cursor-pointer hover:border-line-strong hover:text-chalk',
    onClick && active && 'cursor-pointer hover:bg-white',
    className
  );

  if (!onClick) return <span className={styles}>{children}</span>;

  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={styles}>
      {children}
    </button>
  );
}
