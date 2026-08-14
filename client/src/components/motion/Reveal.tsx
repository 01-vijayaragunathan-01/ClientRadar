// ─── Reveal ───────────────────────────────────────────────────────────────────
// Scroll-triggered entrance animation. Wrap a block to fade/lift it into view,
// or pass `stagger` to animate its direct children in sequence instead.

import React, { useLayoutEffect, useRef } from 'react';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Render as a different element — useful for lists and sections. */
  as?: 'div' | 'section' | 'ul' | 'header' | 'article' | 'span';
  /** Distance in px the block travels upward as it appears. */
  y?: number;
  delay?: number;
  duration?: number;
  /** When set, direct children animate one after another instead of the wrapper. */
  stagger?: number;
  /** ScrollTrigger start position. */
  start?: string;
}

export function Reveal({
  children,
  className,
  as: Tag = 'div',
  y = 24,
  delay = 0,
  duration = 0.9,
  stagger,
  start = 'top 85%',
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const targets: Element[] = stagger ? Array.from(el.children) : [el];
    if (targets.length === 0) return;

    if (prefersReducedMotion()) {
      gsap.set(targets, { opacity: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.from(targets, {
        opacity: 0,
        y,
        duration,
        delay,
        ease: EASE,
        stagger: stagger ?? 0,
        scrollTrigger: { trigger: el, start, once: true },
      });
    }, el);

    return () => ctx.revert();
  }, [y, delay, duration, stagger, start]);

  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  );
}
