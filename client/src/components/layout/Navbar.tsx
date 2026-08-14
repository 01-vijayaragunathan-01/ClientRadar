// ─── Public Navbar ────────────────────────────────────────────────────────────

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';
import { handleAnchorClick } from '@/lib/scroll';

const NAV_LINKS = [
  { label: 'Sectors', href: '#sectors' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Scoring', href: '#scoring' },
  { label: 'Who it’s for', href: '#professionals' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
        scrolled ? 'border-line bg-ink/80 backdrop-blur-xl' : 'border-transparent bg-transparent'
      )}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <nav className="flex h-16 items-center justify-between" aria-label="Main">
          <Logo />

          <div className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                onClick={handleAnchorClick}
                className="text-[13px] text-ash transition-colors hover:text-chalk"
              >
                {label}
              </a>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              to={ROUTES.LOGIN}
              className="px-4 text-[13px] text-ash transition-colors hover:text-chalk"
            >
              Sign in
            </Link>
            <Button size="sm" onClick={() => navigate(ROUTES.REGISTER)}>
              Get started
            </Button>
          </div>

          <button
            className="cursor-pointer p-2 text-ash md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </nav>

        {mobileOpen && (
          <div className="flex flex-col gap-1 border-t border-line py-4 md:hidden">
            {NAV_LINKS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                onClick={(e) => {
                  handleAnchorClick(e);
                  setMobileOpen(false);
                }}
                className="rounded-lg px-2 py-2.5 text-[14px] text-ash transition-colors hover:bg-elevated hover:text-chalk"
              >
                {label}
              </a>
            ))}
            <Link
              to={ROUTES.LOGIN}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-2 py-2.5 text-[14px] text-ash transition-colors hover:bg-elevated hover:text-chalk"
            >
              Sign in
            </Link>
            <Button
              fullWidth
              className="mt-3"
              onClick={() => {
                navigate(ROUTES.REGISTER);
                setMobileOpen(false);
              }}
            >
              Get started
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
