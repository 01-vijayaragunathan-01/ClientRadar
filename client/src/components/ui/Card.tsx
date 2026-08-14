// ─── Card ─────────────────────────────────────────────────────────────────────

import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingStyles = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-7',
};

export function Card({ children, className, hover = false, onClick, padding = 'md' }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-line bg-panel',
        paddingStyles[padding],
        hover &&
          'cursor-pointer transition-colors duration-200 hover:border-line-strong hover:bg-raised',
        onClick && !hover && 'cursor-pointer',
        className
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, icon, action, className }: CardHeaderProps) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="flex items-start gap-2.5">
        {icon && <span className="mt-0.5 shrink-0 text-slate">{icon}</span>}
        <div>
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-chalk">
            {title}
          </h3>
          {subtitle && <p className="mt-0.5 text-[12px] text-slate">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
