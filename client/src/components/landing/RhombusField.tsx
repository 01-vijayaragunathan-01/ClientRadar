// ─── RhombusField ─────────────────────────────────────────────────────────────
// Outlined rotated squares drifting in the corners of a section. Purely
// decorative: `aria-hidden`, no pointer events, and skipped entirely under
// reduced motion so it never competes with the content for attention.

import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

interface Shape {
  /** Tailwind position utilities for this shape. */
  position: string;
  size: number;
  /** Travel in px across the section's scroll pass. Negative drifts up. */
  drift: number;
  rotation: number;
  opacity: number;
}

const CORNER_SHAPES: Shape[] = [
  { position: 'top-[8%] left-[4%]', size: 120, drift: -70, rotation: 28, opacity: 0.5 },
  { position: 'top-[18%] right-[7%]', size: 72, drift: 90, rotation: -34, opacity: 0.35 },
  { position: 'bottom-[12%] left-[9%]', size: 56, drift: 60, rotation: 40, opacity: 0.3 },
  { position: 'bottom-[16%] right-[5%]', size: 148, drift: -85, rotation: -22, opacity: 0.45 },
];

interface RhombusFieldProps {
  className?: string;
  /** Render fewer shapes in tighter sections. */
  shapes?: Shape[];
}

export function RhombusField({ className, shapes = CORNER_SHAPES }: RhombusFieldProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>('[data-rhombus]').forEach((shape, i) => {
        const drift = Number(shape.dataset.drift ?? 0);
        const spin = Number(shape.dataset.rotation ?? 0);

        // Scrubbed against the section, so the shapes track scroll rather than
        // animating on a timer the reader cannot influence.
        gsap.fromTo(
          shape,
          { y: -drift / 2, rotate: spin },
          {
            y: drift / 2,
            rotate: spin + (i % 2 === 0 ? 26 : -26),
            ease: 'none',
            scrollTrigger: {
              trigger: el.parentElement ?? el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          }
        );
      });
    }, el);

    return () => ctx.revert();
  }, [shapes]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      {shapes.map((shape, i) => (
        <span
          key={i}
          data-rhombus
          data-drift={shape.drift}
          data-rotation={shape.rotation}
          className={cn('absolute block border border-line-strong', shape.position)}
          style={{
            width: shape.size,
            height: shape.size,
            opacity: shape.opacity,
            transform: `rotate(${shape.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}
