// ─── Footer ───────────────────────────────────────────────────────────────────

import { Link } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';
import { handleAnchorClick } from '@/lib/scroll';

const PRODUCT_LINKS = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD },
  { label: 'Opportunities', to: ROUTES.OPPORTUNITIES },
  { label: 'Saved', to: ROUTES.SAVED },
  { label: 'Profile', to: ROUTES.PROFILE },
];

const RESOURCE_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Scoring model', href: '#scoring' },
  { label: 'Who it’s for', href: '#professionals' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo />
            <p className="mt-5 max-w-xs text-[13px] leading-relaxed text-slate">
              Opportunity intelligence for independent service providers. Every match comes with the
              reasoning behind it.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="mb-5 font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
              Product
            </h3>
            <ul className="space-y-3">
              {PRODUCT_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[13px] text-ash transition-colors hover:text-chalk"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="mb-5 font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
              Learn
            </h3>
            <ul className="space-y-3">
              {RESOURCE_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={handleAnchorClick}
                    className="text-[13px] text-ash transition-colors hover:text-chalk"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] tracking-wide text-faint">
            © {year} ClientRadar
          </p>
          <p className="max-w-md text-[11px] leading-relaxed text-faint">
            ClientRadar identifies prospects from publicly available business signals. It does not
            guarantee that any business will become a customer.
          </p>
        </div>
      </div>
    </footer>
  );
}
