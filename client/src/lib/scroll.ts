// ─── Anchor scrolling ─────────────────────────────────────────────────────────
// Smooth scrolling is done here rather than with CSS `scroll-behavior: smooth`,
// which desynchronises ScrollTrigger and stops pinned sections holding.

/** Scrolls to a section id, honouring the user's reduced-motion preference. */
export function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}

/** Click handler for in-page `href="#section"` links. */
export function handleAnchorClick(event: React.MouseEvent<HTMLAnchorElement>): void {
  const href = event.currentTarget.getAttribute('href');
  if (!href?.startsWith('#')) return;

  event.preventDefault();
  scrollToSection(href.slice(1));
}
