// ─── NicheSwitcher ────────────────────────────────────────────────────────────
// Lets a provider keep several lines of work on one account and choose which
// one a search runs against.
//
// This matters beyond convenience: the active niche decides which gaps count,
// and de-duplication is scoped to it — so the same café can surface as a lead
// for web work and again for video editing, without either hiding the other.

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { nicheService } from '@/services/nicheService';
import { apiErrorMessage } from '@/services/leadService';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/toast';
import type { Niche } from '@/types/lead';

interface NicheSwitcherProps {
  /** Called whenever the active niche changes, so the page can refetch. */
  onChange?: (niche: Niche) => void;
}

export function NicheSwitcher({ onChange }: NicheSwitcherProps) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const niches = useQuery({ queryKey: ['niches'], queryFn: nicheService.list });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['niches'] });
    // Leads are filtered by niche, so the feed is stale the moment this changes.
    queryClient.invalidateQueries({ queryKey: ['leads'] });
  };

  const activate = useMutation({
    mutationFn: (id: string) => nicheService.activate(id),
    onSuccess: (niche) => {
      refresh();
      onChange?.(niche);
      toast.success(`Now searching as "${niche.name}".`);
    },
    onError: (e) => { const m = apiErrorMessage(e, 'Could not switch line of work.'); setError(m); toast.error(m); },
  });

  const create = useMutation({
    mutationFn: () => nicheService.create(name.trim(), description.trim()),
    onSuccess: (niche) => {
      setAdding(false);
      setName('');
      setDescription('');
      setError('');
      refresh();
      onChange?.(niche);
      toast.success(`Added "${niche.name}" — it is now the active line of work.`);
    },
    onError: (e) => {
      const message = apiErrorMessage(e, 'Could not add that line of work.');
      setError(message);
      toast.error(message);
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => nicheService.remove(id),
    onSuccess: refresh,
    onError: (e) => setError(apiErrorMessage(e, 'Could not remove that line of work.')),
  });

  const list = niches.data ?? [];

  // Same 20-character server minimum as the setup panel.
  const missingChars = 20 - description.trim().length;

  return (
    <section className="rounded-2xl border border-line bg-panel p-6" aria-label="Lines of work">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
            Line of work
          </p>
          <p className="mt-2 max-w-md text-[13px] leading-relaxed text-ash">
            Searches run against whichever is selected. Each keeps its own leads, so adding a
            second trade never disturbs the first.
          </p>
        </div>

        {!adding && (
          <Button size="sm" variant="secondary" leftIcon={<Plus size={14} />} onClick={() => setAdding(true)}>
            Add another
          </Button>
        )}
      </div>

      {/* Existing niches */}
      {list.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {list.map((niche) => {
            const active = niche.isActive;
            return (
              <li key={niche.id}>
                <span
                  className={cn(
                    'group inline-flex items-center gap-2 rounded-full border py-1.5 pr-2 pl-3.5 transition-colors',
                    active
                      ? 'border-chalk bg-chalk text-ink'
                      : 'border-line bg-elevated text-ash hover:border-line-strong'
                  )}
                >
                  <button
                    onClick={() => !active && activate.mutate(niche.id)}
                    disabled={activate.isPending}
                    aria-pressed={active}
                    className={cn('cursor-pointer text-[12.5px] font-medium', active && 'cursor-default')}
                  >
                    {active && <Check size={12} className="mr-1.5 inline" />}
                    {niche.name}
                    <span className={cn('ml-2 font-mono text-[10px]', active ? 'text-ink/60' : 'text-faint')}>
                      {niche.leadCount}
                    </span>
                  </button>

                  {/* Only offered when more than one exists — deleting the last
                      one would leave nothing to search with. */}
                  {list.length > 1 && (
                    <button
                      onClick={() => remove.mutate(niche.id)}
                      aria-label={`Remove ${niche.name}`}
                      className={cn(
                        'cursor-pointer rounded-full p-1 transition-colors',
                        active ? 'hover:bg-ink/10' : 'text-faint hover:text-chalk'
                      )}
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add form */}
      {adding && (
        <div className="mt-6 space-y-4 border-t border-line pt-6">
          <Input
            label="Name it"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Video editing"
          />
          <Textarea
            label="Describe this work"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="I edit short-form video and reels for cafes and gyms in Chennai. Projects run 5,000 to 25,000 rupees."
            hint="Plain language. The AI reads this to work out who your clients are."
          />

          <div className="flex flex-wrap gap-3">
            {/* Clickable even when incomplete: an inert button with a
                not-allowed cursor tells the user nothing about what is wrong. */}
            <Button
              onClick={() => {
                if (name.trim().length < 2) {
                  toast.error('Give this line of work a name first.');
                  return;
                }
                if (missingChars > 0) {
                  toast.error(
                    `Add ${missingChars} more character${missingChars === 1 ? '' : 's'} describing the work.`
                  );
                  return;
                }
                create.mutate();
              }}
              loading={create.isPending}
              leftIcon={<Sparkles size={14} />}
            >
              {create.isPending ? 'Analysing' : 'Analyse & add'}
            </Button>

            {missingChars > 0 && (
              <span className="self-center font-mono text-[11px] text-faint">
                {missingChars} more character{missingChars === 1 ? '' : 's'} needed
              </span>
            )}
            <Button
              variant="ghost"
              leftIcon={<X size={14} />}
              onClick={() => {
                setAdding(false);
                setError('');
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-[12.5px] text-chalk">
          {error}
        </p>
      )}

      {!niches.isLoading && list.length === 0 && !adding && (
        <p className="mt-5 text-[13px] text-slate">
          No lines of work yet. Add one to describe what you sell.
        </p>
      )}
    </section>
  );
}
