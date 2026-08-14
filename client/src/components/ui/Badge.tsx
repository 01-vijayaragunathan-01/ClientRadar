// ─── Badge ────────────────────────────────────────────────────────────────────
// Variants are monochrome: emphasis comes from fill and border weight, so a
// "new" badge reads louder than a "neutral" one without introducing a hue.

import React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'neutral' | 'new';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'border border-line bg-elevated text-ash',
  neutral: 'border border-line bg-elevated text-ash',
  primary: 'border border-chalk bg-chalk text-ink',
  new: 'border border-chalk bg-chalk text-ink',
  success: 'border border-chalk/30 bg-chalk/10 text-chalk',
  warning: 'border border-line-strong bg-transparent text-ash',
  danger: 'border border-line-strong bg-transparent text-slate line-through decoration-slate/50',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-0.5 text-[11px]',
};

export function Badge({ variant = 'default', size = 'md', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-mono font-medium tracking-wide uppercase',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {children}
    </span>
  );
}
