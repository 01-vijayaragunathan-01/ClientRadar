// ─── Tabs ─────────────────────────────────────────────────────────────────────

import { cn } from '@/lib/utils';

interface Tab<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  tabs: Tab<T>[];
  activeTab: T;
  onChange: (tab: T) => void;
  className?: string;
}

export function Tabs<T extends string>({ tabs, activeTab, onChange, className }: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn('flex flex-wrap items-center gap-1 border-b border-line', className)}
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative -mb-px cursor-pointer px-4 py-3 text-[13px] font-medium transition-colors duration-150',
              'border-b',
              active
                ? 'border-chalk text-chalk'
                : 'border-transparent text-slate hover:text-ash'
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-2 font-mono text-[11px] tabular-nums opacity-60">{tab.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
