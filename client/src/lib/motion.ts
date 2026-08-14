// ─── GSAP setup ───────────────────────────────────────────────────────────────
// Single place where GSAP and ScrollTrigger are registered so every component
// shares one instance and one set of scroll listeners.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// The house easing curve. Everything decelerates the same way so unrelated
// animations on screen at once still feel like one system.
export const EASE = 'power3.out';

/** Honour the OS "reduce motion" setting — we skip animation entirely rather than shortening it. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * ScrollTrigger measures positions at creation time, so it has to be told when
 * layout shifts underneath it — late-loading images are the usual culprit.
 */
export function refreshScrollTriggers(): void {
  ScrollTrigger.refresh();
}

export { gsap, ScrollTrigger };
