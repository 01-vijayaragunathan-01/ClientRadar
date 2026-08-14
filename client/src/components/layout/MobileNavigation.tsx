// ─── Mobile Navigation ────────────────────────────────────────────────────────

import { Link, useLocation } from 'react-router-dom';
import { Bookmark, LayoutDashboard, Radar, Settings, User } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: 'Home', to: ROUTES.DASHBOARD },
  { icon: Radar, label: 'Find', to: ROUTES.FIND_LEADS },
  { icon: Bookmark, label: 'Saved', to: ROUTES.SAVED },
  { icon: User, label: 'Profile', to: ROUTES.PROFILE },
  { icon: Settings, label: 'Settings', to: ROUTES.SETTINGS },
];

export function MobileNavigation() {
  const location = useLocation();

  const isActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 backdrop-blur-xl lg:hidden"
      aria-label="Mobile"
    >
      <ul className="flex items-stretch">
        {NAV_ITEMS.map(({ icon: Icon, label, to }) => {
          const active = isActive(to);
          return (
            <li key={to} className="flex-1">
              <Link
                to={to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1.5 py-3 text-[10px] font-medium transition-colors',
                  active ? 'text-chalk' : 'text-slate hover:text-ash'
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
