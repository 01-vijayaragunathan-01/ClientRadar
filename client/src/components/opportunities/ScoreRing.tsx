// ─── Score Ring ───────────────────────────────────────────────────────────────
// Circular readout of the match score. The arc is drawn with GSAP on mount so
// the number and the arc land together.

import { useLayoutEffect, useRef } from 'react';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { getScoreLabel } from '@/lib/utils';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  className?: string;
}

export function ScoreRing({
  score,
  size = 120,
  strokeWidth = 6,
  showLabel = true,
  className,
}: ScoreRingProps) {
  const arcRef = useRef<SVGCircleElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);

  const clamped = Math.min(100, Math.max(0, Number.isFinite(score) ? score : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  useLayoutEffect(() => {
    const arc = arcRef.current;
    const numberEl = numberRef.current;
    if (!arc || !numberEl) return;

    if (prefersReducedMotion()) {
      gsap.set(arc, { strokeDashoffset: offset });
      numberEl.textContent = String(Math.round(clamped));
      return;
    }

    const counter = { n: 0 };
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .fromTo(
          arc,
          { strokeDashoffset: circumference },
          { strokeDashoffset: offset, duration: 1.3, ease: EASE }
        )
        .to(
          counter,
          {
            n: clamped,
            duration: 1.3,
            ease: EASE,
            onUpdate: () => {
              numberEl.textContent = String(Math.round(counter.n));
            },
          },
          0
        );
    });

    return () => ctx.revert();
  }, [clamped, circumference, offset]);

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className ?? ''}`}
      role="img"
      aria-label={`Match score ${Math.round(clamped)} out of 100, ${getScoreLabel(clamped)}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-line"
        />
        <circle
          ref={arcRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="stroke-chalk"
        />
      </svg>

      {showLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            ref={numberRef}
            className="font-display text-[1.9rem] leading-none font-semibold tracking-[-0.04em] text-chalk tabular-nums"
          >
            0
          </span>
          <span className="mt-2 font-mono text-[9px] tracking-[0.16em] text-slate uppercase">
            {getScoreLabel(clamped)}
          </span>
        </div>
      )}
    </div>
  );
}
