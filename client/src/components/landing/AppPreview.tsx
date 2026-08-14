// ─── AppPreview ───────────────────────────────────────────────────────────────
// Framed mock of the ranked opportunity feed. Built from real markup rather
// than a screenshot so it stays sharp on every display and reflows on mobile.

import { Bookmark, Compass, LayoutDashboard, Search, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Row {
  score: number;
  name: string;
  meta: string;
  gaps: string[];
}

const ROWS: Row[] = [
  { score: 91, name: 'Anjappar Chettinad', meta: 'Restaurant · Egmore', gaps: ['Website', 'Ordering', 'Booking'] },
  { score: 87, name: 'The Brew Room', meta: 'Cafe · Besant Nagar', gaps: ['Online menu', 'Booking'] },
  { score: 84, name: 'Spice Garden', meta: 'Restaurant · Anna Nagar', gaps: ['Website', 'Online menu'] },
  { score: 76, name: 'Urban Cuts', meta: 'Salon · Adyar', gaps: ['Booking'] },
  { score: 68, name: 'FreshMart Grocery', meta: 'Retail · Velachery', gaps: ['Website'] },
];

const SIDEBAR_ICONS = [LayoutDashboard, Compass, Bookmark, User];

export function AppPreview({ className }: { className?: string }) {
  return (
    <div
      aria-label="Preview of the ClientRadar opportunity feed"
      className={cn(
        'overflow-hidden rounded-2xl border border-line-strong bg-panel shadow-2xl shadow-black/60',
        className
      )}
    >
      {/* Window chrome */}
      <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        <span className="ml-3 hidden rounded-md bg-ink px-3 py-1 font-mono text-[10px] text-faint sm:block">
          clientradar.app/opportunities
        </span>
      </div>

      <div className="flex">
        {/* Sidebar rail */}
        <div className="hidden w-14 shrink-0 flex-col items-center gap-5 border-r border-line py-6 sm:flex">
          {SIDEBAR_ICONS.map((Icon, i) => (
            <Icon
              key={i}
              size={15}
              aria-hidden="true"
              className={i === 1 ? 'text-chalk' : 'text-faint'}
            />
          ))}
        </div>

        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <p className="font-display text-[13px] font-semibold text-chalk">Opportunities</p>
              <p className="mt-0.5 font-mono text-[10px] tracking-wide text-faint">
                24 matches · sorted by best match
              </p>
            </div>
            <span className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[10px] text-faint">
              <Search size={11} />
              <span className="hidden sm:inline">Search</span>
            </span>
          </div>

          {/* Rows */}
          <ul className="divide-y divide-line">
            {ROWS.map((row, i) => (
              <li
                key={row.name}
                className={cn(
                  'flex items-center gap-4 px-5 py-4 transition-colors',
                  i === 0 && 'bg-raised'
                )}
              >
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl border font-mono text-[13px] font-semibold tabular-nums',
                    row.score >= 85
                      ? 'border-chalk bg-chalk text-ink'
                      : row.score >= 75
                        ? 'border-chalk/30 bg-chalk/10 text-chalk'
                        : 'border-line bg-elevated text-slate'
                  )}
                >
                  {row.score}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-chalk">{row.name}</p>
                  <p className="truncate text-[11px] text-slate">{row.meta}</p>
                </div>

                <div className="hidden shrink-0 gap-1.5 md:flex">
                  {row.gaps.map((gap) => (
                    <span
                      key={gap}
                      className="rounded-full border border-line px-2.5 py-1 text-[10px] whitespace-nowrap text-slate"
                    >
                      {gap}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
