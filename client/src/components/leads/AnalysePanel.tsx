// ─── Analyse Panel ────────────────────────────────────────────────────────────
// The control surface: region, area, business type, how many leads. One button
// runs the whole pipeline server-side and returns scored, contactable leads.

import { useState } from 'react';
import { Loader2, Radar } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { AudienceField } from '@/components/leads/AudienceField';
import { leadService, apiErrorMessage } from '@/services/leadService';
import type { DiscoverySummary, Lead, Region } from '@/types/lead';
import { cn } from '@/lib/utils';

const COUNT_OPTIONS = [5, 10, 15, 25].map((n) => ({ value: String(n), label: `${n} leads` }));

const REGIONS: { id: Region; label: string; hint: string }[] = [
  { id: 'india', label: 'India', hint: 'City names resolve to India' },
  { id: 'international', label: 'International', hint: 'Any city worldwide' },
];

interface AnalysePanelProps {
  onResults: (leads: Lead[], summary: DiscoverySummary) => void;
  /** False when the provider has no services saved — nothing could match. */
  ready: boolean;
}

export function AnalysePanel({ onResults, ready }: AnalysePanelProps) {
  const [region, setRegion] = useState<Region>('india');
  const [area, setArea] = useState('Madurai');
  const [category, setCategory] = useState('restaurant');
  const [count, setCount] = useState('10');

  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<DiscoverySummary | null>(null);

  const analyse = async () => {
    setRunning(true);
    setError('');
    setSummary(null);

    try {
      const result = await leadService.discover({
        area: area.trim(),
        region,
        category,
        count: Number(count),
      });

      setSummary(result.summary);
      onResults(result.leads, result.summary);
    } catch (err) {
      setError(apiErrorMessage(err, 'The search failed. Try again in a moment.'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="rounded-3xl border border-line bg-panel p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
            Find clients
          </p>
          <h2 className="mt-2 font-display text-[1.4rem] font-semibold tracking-[-0.03em] text-chalk">
            Analyse a market
          </h2>
        </div>
      </div>

      {/* Region toggle */}
      <div className="mt-6 inline-flex rounded-full border border-line p-1">
        {REGIONS.map((option) => (
          <button
            key={option.id}
            onClick={() => setRegion(option.id)}
            title={option.hint}
            className={cn(
              'cursor-pointer rounded-full px-4 py-1.5 text-[12.5px] transition-colors',
              region === option.id ? 'bg-chalk font-medium text-ink' : 'text-ash hover:text-chalk'
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label={region === 'india' ? 'City or area' : 'City, country'}
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder={region === 'india' ? 'Madurai' : 'Lisbon, Portugal'}
        />
        <AudienceField label="Who to find" value={category} onChange={setCategory} />
        <Select
          label="How many"
          options={COUNT_OPTIONS}
          value={count}
          onChange={(e) => setCount(e.target.value)}
        />
        <div className="flex items-end">
          <Button
            fullWidth
            size="lg"
            onClick={analyse}
            loading={running}
            disabled={!ready || area.trim().length < 2}
            leftIcon={running ? undefined : <Radar size={16} />}
          >
            {running ? 'Analysing…' : 'Analyse'}
          </Button>
        </div>
      </div>

      {!ready && (
        <p className="mt-5 rounded-xl border border-chalk/25 bg-chalk/5 px-4 py-3 text-[12.5px] text-chalk">
          Describe what you do first — the engine matches businesses against your services, so it
          needs to know what you sell before it can find anyone.
        </p>
      )}

      {running && (
        <p className="mt-5 flex items-center gap-2.5 text-[12.5px] text-ash">
          <Loader2 size={14} className="animate-spin" />
          Scanning the area, checking each business, and auditing any websites found. This takes
          20–60 seconds.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-chalk/25 bg-chalk/5 px-4 py-3 text-[12.5px] text-chalk"
        >
          {error}
        </p>
      )}

      {summary && !running && (
        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
          {[
            { term: 'Scanned', value: summary.scanned },
            { term: 'New leads', value: summary.created },
            { term: 'Already seen', value: summary.alreadySeen },
            { term: 'Not a fit', value: summary.noMatchingService },
          ].map((stat) => (
            <div key={stat.term} className="bg-panel px-4 py-3.5">
              <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                {stat.term}
              </dt>
              <dd className="mt-1 font-mono text-[18px] text-chalk tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {summary && !running && summary.created === 0 && (
        <p className="mt-4 text-[12.5px] leading-relaxed text-slate">
          Nothing new in {summary.area}. Every match here is already in your list — try another area
          or a different business type.
        </p>
      )}
    </section>
  );
}
