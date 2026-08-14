// ─── ErrorState ───────────────────────────────────────────────────────────────

import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An unexpected error occurred. Please try again.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-line bg-panel px-6 py-20 text-center',
        className
      )}
    >
      <div className="mb-6 flex size-14 items-center justify-center rounded-2xl border border-chalk/25 bg-chalk/5 text-chalk">
        <AlertTriangle size={24} />
      </div>
      <h3 className="font-display text-[17px] font-semibold tracking-tight text-chalk">{title}</h3>
      <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-slate">{description}</p>
      {onRetry && (
        <div className="mt-7">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
