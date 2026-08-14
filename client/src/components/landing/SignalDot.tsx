// ─── SignalDot ────────────────────────────────────────────────────────────────
// Three-state indicator for digital presence. The palette is monochrome, so the
// states are distinguished by fill: solid = detected, hollow = not detected,
// dashed = unknown. Wording matters here — "not detected" is never rendered as
// "does not exist", because absence from the data is not proof of absence.

import { cn } from '@/lib/utils';

export type SignalStatus = 'detected' | 'not_detected' | 'unknown';

export const SIGNAL_LABELS: Record<SignalStatus, string> = {
  detected: 'Detected',
  not_detected: 'Not detected',
  unknown: 'Unknown',
};

export function SignalDot({ status, className }: { status: SignalStatus; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-2 shrink-0 rounded-full border',
        status === 'detected' && 'border-chalk bg-chalk',
        status === 'not_detected' && 'border-ash bg-transparent',
        status === 'unknown' && 'border-dashed border-faint bg-transparent',
        className
      )}
    />
  );
}

export function SignalRow({ label, status }: { label: string; status: SignalStatus }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-0">
      <span className="flex items-center gap-3 text-[13px] text-ash">
        <SignalDot status={status} />
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-[10px] tracking-[0.12em] uppercase',
          status === 'detected' ? 'text-chalk' : status === 'unknown' ? 'text-faint' : 'text-slate'
        )}
      >
        {SIGNAL_LABELS[status]}
      </span>
    </div>
  );
}
