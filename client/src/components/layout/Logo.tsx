// ─── Logo ─────────────────────────────────────────────────────────────────────
// Concentric radar rings drawn inline so the mark stays crisp at every size and
// inherits the surrounding text colour.

import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { ROUTES } from '@/constants/routes';

interface LogoProps {
  to?: string;
  size?: 'sm' | 'md';
  showWordmark?: boolean;
  className?: string;
}

function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1" opacity="0.25" />
      <circle cx="12" cy="12" r="6" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M12 12L20.5 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ to = ROUTES.HOME, size = 'md', showWordmark = true, className }: LogoProps) {
  return (
    <Link
      to={to}
      aria-label="ClientRadar home"
      className={cn('inline-flex items-center gap-2.5 text-chalk', className)}
    >
      <Mark className={size === 'sm' ? 'size-5' : 'size-6'} />
      {showWordmark && (
        <span
          className={cn(
            'font-display font-semibold tracking-[-0.02em]',
            size === 'sm' ? 'text-[15px]' : 'text-[17px]'
          )}
        >
          ClientRadar
        </span>
      )}
    </Link>
  );
}
