// ─── Progress ─────────────────────────────────────────────────────────────────

import { cn } from '@/lib/utils';

interface ProgressProps {
  value: number; // 0-100
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  label?: string;
  className?: string;
  /** Dimmer fill, for secondary metrics sitting next to a primary one. */
  muted?: boolean;
}

const sizeStyles = {
  sm: 'h-px',
  md: 'h-0.5',
  lg: 'h-1',
};

export function Progress({
  value,
  size = 'md',
  showLabel = false,
  label,
  className,
  muted = false,
}: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));

  return (
    <div className={cn('w-full', className)}>
      {(showLabel || label) && (
        <div className="mb-2 flex items-center justify-between">
          {label && <span className="text-[12px] text-ash">{label}</span>}
          {showLabel && (
            <span className="font-mono text-[12px] font-medium text-chalk tabular-nums">
              {Math.round(clamped)}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className={cn('w-full overflow-hidden rounded-full bg-line', sizeStyles[size])}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-700 ease-out',
            muted ? 'bg-slate' : 'bg-chalk'
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
