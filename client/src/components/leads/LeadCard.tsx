// ─── Lead Card ────────────────────────────────────────────────────────────────
// Everything a freelancer needs to decide whether to make contact: who the
// business is, where, how to reach them, what is missing, and why it scored
// what it did.

import { Globe, Mail, MapPin, Phone, Search, Share2 } from 'lucide-react';
import type { ComponentType } from 'react';
import { SCORE_TIER_STYLES, cn, getScoreTier } from '@/lib/utils';
import { CompetitionMeter } from '@/components/opportunities/CompetitionMeter';
import { Chip } from '@/components/ui/Chip';
import type { Lead, LeadStatus } from '@/types/lead';

const CHANNEL_ICONS: Record<string, ComponentType<{ size?: number; className?: string }>> = {
  phone: Phone,
  email: Mail,
  website: Globe,
  social: Share2,
  lookup: Search,
  map: MapPin,
};

/** Stages a lead can be moved to from the card itself. */
const STATUS_ACTIONS: { status: LeadStatus; label: string }[] = [
  { status: 'saved', label: 'Save' },
  { status: 'contacted', label: 'Contacted' },
  { status: 'interested', label: 'Interested' },
  { status: 'not_interested', label: 'Not for me' },
];

interface LeadCardProps {
  lead: Lead;
  onOpen?: (lead: Lead) => void;
  /** When supplied, the card renders inline stage controls. */
  onStatusChange?: (id: string, status: LeadStatus) => void | Promise<void>;
  /** Disables the stage controls while a change is in flight. */
  busy?: boolean;
  className?: string;
}

export function LeadCard({ lead, onOpen, onStatusChange, busy = false, className }: LeadCardProps) {
  const { business } = lead;
  const tier = getScoreTier(lead.score);

  return (
    <article
      className={cn(
        'flex flex-col rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-line-strong',
        className
      )}
    >
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-[15px] font-semibold tracking-[-0.02em] text-chalk">
            {business.name}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-slate">
            <MapPin size={11} className="shrink-0" />
            <span className="truncate">
              {business.categoryLabel} · {business.area || business.city}
              {business.country ? ` · ${business.country}` : ''}
            </span>
          </p>
        </div>

        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-2xl border font-mono text-[15px] font-semibold tabular-nums',
            SCORE_TIER_STYLES[tier]
          )}
          aria-label={`Match score ${lead.score} out of 100`}
        >
          {Math.round(lead.score)}
        </span>
      </header>

      {/* How to reach them. Direct routes first; if there are none, the lookup
          routes are shown instead of leaving the card with a dead end. */}
      <div className="mt-4 border-y border-line py-4">
        <p className="mb-2.5 font-mono text-[9px] tracking-[0.18em] text-faint uppercase">
          {lead.hasDirectContact ? 'How to reach them' : 'No direct contact — try these'}
        </p>

        <ul className="space-y-1.5 text-[12.5px]">
          {(lead.hasDirectContact
            ? lead.contactChannels.filter((c) => c.direct)
            : lead.contactChannels
          )
            .slice(0, 4)
            .map((channel) => {
              const Icon = CHANNEL_ICONS[channel.kind] ?? Globe;
              return (
                <li key={`${channel.kind}-${channel.value}`} className="flex items-start gap-2.5">
                  <Icon size={12} className="mt-0.5 shrink-0 text-faint" />
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="min-w-0 flex-1 truncate text-chalk underline-offset-4 hover:underline"
                    title={`${channel.label} · from ${channel.source}`}
                  >
                    {channel.value}
                  </a>
                  {channel.source === 'website' && (
                    <span className="shrink-0 font-mono text-[9px] text-faint">from site</span>
                  )}
                </li>
              );
            })}
        </ul>

        {business.address && (
          <p className="mt-3 flex items-start gap-2.5 text-[12px] text-slate">
            <MapPin size={12} className="mt-0.5 shrink-0 text-faint" />
            {business.address}
          </p>
        )}
      </div>

      {lead.detectedNeeds.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 font-mono text-[9px] tracking-[0.18em] text-faint uppercase">
            What is missing
          </p>
          <ul className="space-y-1.5">
            {lead.detectedNeeds.slice(0, 4).map((need) => (
              <li key={need.id} className="flex items-start gap-2.5 text-[12.5px] text-ash">
                <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-slate" />
                {need.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      {onStatusChange && (
        <div className="mt-5 flex flex-wrap items-center gap-1.5 border-t border-line pt-4">
          {STATUS_ACTIONS.map((action) => (
            <Chip
              key={action.status}
              size="sm"
              active={lead.status === action.status}
              onClick={busy ? undefined : () => void onStatusChange(lead.id, action.status)}
            >
              {action.label}
            </Chip>
          ))}
        </div>
      )}

      <footer className="mt-auto flex items-center justify-between gap-3 pt-5">
        <CompetitionMeter level={lead.competitionLevel} showLabel={false} />
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-faint">
            {lead.distanceKm > 0 ? `${lead.distanceKm.toFixed(1)} km` : business.currency}
          </span>
          {onOpen && (
            <button
              onClick={() => onOpen(lead)}
              className="cursor-pointer rounded-full border border-line-strong px-3.5 py-1.5 text-[12px] text-chalk transition-colors hover:border-chalk"
            >
              Details
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
