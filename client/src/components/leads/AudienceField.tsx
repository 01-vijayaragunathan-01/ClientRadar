// ─── AudienceField ────────────────────────────────────────────────────────────
// Who the search should look for.
//
// This replaced a fixed dropdown of physical business types, which offered a
// video editor "Event venues" and had no way to express "content creators" —
// the clients that trade actually has. Two things changed: the suggestions come
// from the active line of work, and anything can simply be typed. Free text is
// resolved server-side, so the field is a shortcut rather than a constraint.

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, Search } from 'lucide-react';
import { apiClient } from '@/lib/axios';
import { cn } from '@/lib/utils';

export interface AudienceOption {
  id: string;
  label: string;
  kind: 'place' | 'creator';
  suggested: boolean;
}

interface AudienceResponse {
  audiences: AudienceOption[];
  creatorSearchEnabled: boolean;
  nicheName: string | null;
}

async function fetchAudiences(): Promise<AudienceResponse> {
  const { data } = await apiClient.get<{ success: boolean; data: AudienceResponse }>(
    '/leads/audiences'
  );
  return data.data;
}

interface AudienceFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export function AudienceField({ value, onChange, label = 'Who to find' }: AudienceFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery({ queryKey: ['audiences'], queryFn: fetchAudiences });

  const options = data?.audiences ?? [];
  const selected = options.find((o) => o.id === value);

  // What is shown in the closed field: the chosen option's label, or whatever
  // free text was typed.
  const display = selected?.label ?? value;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const normalised = query.trim().toLowerCase();
  const filtered = normalised
    ? options.filter((o) => o.label.toLowerCase().includes(normalised))
    : options;

  const suggested = filtered.filter((o) => o.suggested);
  const others = filtered.filter((o) => !o.suggested);

  const commitFreeText = () => {
    const text = query.trim();
    if (text.length < 2) return;
    onChange(text);
    setOpen(false);
    setQuery('');
  };

  const pick = (option: AudienceOption) => {
    onChange(option.id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="flex flex-col gap-2" ref={wrapRef}>
      <label className="font-mono text-[10px] font-medium tracking-[0.14em] text-slate uppercase">
        {label}
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={cn(
            'flex h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border bg-raised px-4 text-left text-sm',
            'transition-colors duration-150 focus:outline-none',
            open ? 'border-ash' : 'border-line hover:border-line-strong'
          )}
        >
          <span className={cn('truncate', display ? 'text-chalk' : 'text-faint')}>
            {display || 'Choose or type…'}
          </span>
          <ChevronDown size={15} className="shrink-0 text-slate" />
        </button>

        {open && (
          <div className="absolute z-40 mt-2 w-full overflow-hidden rounded-xl border border-line-strong bg-elevated shadow-2xl shadow-black/60">
            <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
              <Search size={13} className="shrink-0 text-slate" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (filtered.length === 1) pick(filtered[0]);
                    else commitFreeText();
                  }
                  if (e.key === 'Escape') setOpen(false);
                }}
                placeholder="Search, or describe your clients…"
                className="w-full bg-transparent text-[13px] text-chalk placeholder:text-faint focus:outline-none"
              />
            </div>

            <div className="max-h-72 overflow-y-auto py-1">
              {/* Anything typed can be used directly — this is the escape hatch
                  from a fixed list, and the server maps it with AI. */}
              {normalised.length >= 2 && !filtered.some((o) => o.label.toLowerCase() === normalised) && (
                <button
                  type="button"
                  onClick={commitFreeText}
                  className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-[13px] text-chalk hover:bg-raised"
                >
                  <span className="font-mono text-[10px] text-faint">USE</span>
                  <span className="truncate">“{query.trim()}”</span>
                </button>
              )}

              {suggested.length > 0 && (
                <p className="px-4 pt-3 pb-1.5 font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Suggested for {data?.nicheName ?? 'your work'}
                </p>
              )}
              {suggested.map((option) => (
                <Row key={option.id} option={option} active={option.id === value} onPick={pick} />
              ))}

              {others.length > 0 && (
                <p className="px-4 pt-3 pb-1.5 font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Everything else
                </p>
              )}
              {others.map((option) => (
                <Row key={option.id} option={option} active={option.id === value} onPick={pick} />
              ))}

              {filtered.length === 0 && normalised.length < 2 && (
                <p className="px-4 py-6 text-center text-[12.5px] text-slate">No matches.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({
  option,
  active,
  onPick,
}: {
  option: AudienceOption;
  active: boolean;
  onPick: (o: AudienceOption) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(option)}
      className={cn(
        'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] transition-colors',
        active ? 'bg-raised text-chalk' : 'text-ash hover:bg-raised hover:text-chalk'
      )}
    >
      <span className="truncate">{option.label}</span>
      <span className="flex shrink-0 items-center gap-2">
        {option.kind === 'creator' && (
          <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[9px] text-faint">
            creator
          </span>
        )}
        {active && <Check size={13} />}
      </span>
    </button>
  );
}
