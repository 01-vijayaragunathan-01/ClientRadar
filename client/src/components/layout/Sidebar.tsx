// ─── App Sidebar ──────────────────────────────────────────────────────────────

import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Compass, LayoutDashboard, LogOut, Radar, Settings, User, Shield } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_GROUPS = [
  {
    label: 'Discover',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', to: ROUTES.DASHBOARD },
      { icon: Radar, label: 'Find leads', to: ROUTES.FIND_LEADS },
      { icon: Compass, label: 'Opportunities', to: ROUTES.OPPORTUNITIES },
      { icon: Bookmark, label: 'Saved', to: ROUTES.SAVED },
    ],
  },
  {
    label: 'Account',
    items: [
      { icon: User, label: 'Profile', to: ROUTES.PROFILE },
      { icon: Settings, label: 'Settings', to: ROUTES.SETTINGS },
    ],
  },
];

/** Shown only to accounts on the server's admin allow-list. */
const ADMIN_GROUP = {
  label: 'Operations',
  items: [{ icon: Shield, label: 'Admin', to: ROUTES.ADMIN }],
};

export function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();

  const groups = user?.isAdmin ? [...NAV_GROUPS, ADMIN_GROUP] : NAV_GROUPS;

  const isActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <aside
      className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-panel lg:flex"
      aria-label="Sidebar"
    >
      <div className="flex h-16 shrink-0 items-center border-b border-line px-6">
        <Logo to={ROUTES.DASHBOARD} size="sm" />
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-6" aria-label="Application">
        {groups.map((group) => (
          <div key={group.label} className="mb-7 last:mb-0">
            <p className="mb-3 px-3 font-mono text-[10px] tracking-[0.18em] text-faint uppercase">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map(({ icon: Icon, label, to }) => {
                const active = isActive(to);
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors duration-150',
                        active
                          ? 'bg-elevated font-medium text-chalk'
                          : 'text-ash hover:bg-raised hover:text-chalk'
                      )}
                    >
                      <Icon size={16} className={active ? 'text-chalk' : 'text-slate'} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-line p-4">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <Avatar name={user?.name ?? 'User'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-chalk">{user?.name ?? 'User'}</p>
            <p className="truncate text-[11px] text-slate">{user?.email ?? ''}</p>
          </div>
          <button
            onClick={logout}
            aria-label="Sign out"
            title="Sign out"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate transition-colors hover:bg-elevated hover:text-chalk"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}
