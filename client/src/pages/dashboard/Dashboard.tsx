// ─── Dashboard ────────────────────────────────────────────────────────────────
// The working surface: describe what you do, analyse a market, and read the
// leads that come back. Everything shown here is a real record produced by the
// discovery pipeline — there is no sample data on this page.

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { AnalysePanel } from '@/components/leads/AnalysePanel';
import { useQuery } from '@tanstack/react-query';
import { NicheSwitcher } from '@/components/leads/NicheSwitcher';
import { nicheService } from '@/services/nicheService';
import { LeadCard } from '@/components/leads/LeadCard';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/hooks/useAuth';
import { getGreeting } from '@/lib/utils';
import { toast } from '@/lib/toast';
import { apiErrorMessage, leadService, profileService } from '@/services/leadService';
import type { DiscoverySummary, Lead, ParseProfileResponse, ProviderTargetingProfile } from '@/types/lead';

/** Server-side minimum for a description the parser can work with. */
const MIN_DESCRIPTION = 20;

// ─── Profile setup ────────────────────────────────────────────────────────────

function ProfileSetup({ onSaved }: { onSaved: () => void }) {
  const [description, setDescription] = useState('');
  const [parsed, setParsed] = useState<ParseProfileResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // The server needs 20 characters to have anything to work with. Rather than
  // silently disabling the button — which reads as the app being broken — the
  // shortfall is shown as you type and explained if you click anyway.
  const remaining = MIN_DESCRIPTION - description.trim().length;
  const tooShort = remaining > 0;

  const analyse = async () => {
    if (tooShort) {
      toast.error(`Add ${remaining} more character${remaining === 1 ? '' : 's'} so we have enough to work with.`);
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await profileService.parse(description);
      setParsed(result);

      if (result.source === 'ai') {
        toast.success('Read your description — check what we understood below.');
      } else {
        // A fallback is not a failure, and saying so avoids the impression that
        // nothing happened.
        toast.error('AI is busy — we extracted these fields ourselves. Please check them.');
      }
    } catch (err) {
      const message = apiErrorMessage(err, 'Could not read that description.');
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!parsed) return;
    setBusy(true);
    try {
      await profileService.save(description, parsed.profile);
      toast.success('Saved. You can run a search now.');
      onSaved();
    } catch (err) {
      const message = apiErrorMessage(err, 'Could not save your profile.');
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <p className="font-mono text-[10px] tracking-[0.2em] text-slate uppercase">Step one</p>
      <h2 className="mt-2 font-display text-[1.5rem] font-semibold tracking-[-0.03em] text-chalk">
        Tell us what you do
      </h2>
      <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-ash">
        Write it however you like — your craft, who you work with, where, and what a project usually
        costs. This is read once to work out what to look for; nothing is scored by a language
        model.
      </p>

      <div className="mt-6">
        <Textarea
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="I'm a resin artist in Coimbatore. I make custom tabletops, signage and gift pieces for cafes and boutiques. Projects usually run ₹8,000 to ₹40,000."
        />
      </div>

      {error && (
        <p role="alert" className="mt-4 text-[12.5px] text-chalk">
          {error}
        </p>
      )}

      {parsed && (
        <div className="mt-6 rounded-2xl border border-line bg-ink p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[10px] tracking-[0.16em] text-slate uppercase">
              What we understood
            </p>
            <span className="font-mono text-[10px] text-faint">
              {parsed.source === 'ai' ? 'read by AI' : 'read without AI'}
            </span>
          </div>

          {parsed.warning && (
            <p className="mt-3 text-[12px] leading-relaxed text-ash">{parsed.warning}</p>
          )}

          <dl className="mt-5 space-y-4 text-[13px]">
            <div>
              <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">You are</dt>
              <dd className="mt-1.5 text-chalk">{parsed.profile.professionalType}</dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                Services
              </dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {parsed.profile.services.map((s) => (
                  <Chip key={s} size="sm">
                    {s.replace(/_/g, ' ')}
                  </Chip>
                ))}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                Businesses to target
              </dt>
              <dd className="mt-2 flex flex-wrap gap-1.5">
                {parsed.profile.targetIndustries.length > 0 ? (
                  parsed.profile.targetIndustries.map((i) => (
                    <Chip key={i} size="sm">
                      {i.replace(/_/g, ' ')}
                    </Chip>
                  ))
                ) : (
                  <span className="text-slate">Any — you can narrow this per search</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={confirm} loading={busy}>
              Looks right — save it
            </Button>
            <Button variant="ghost" onClick={() => setParsed(null)}>
              Rewrite
            </Button>
          </div>
        </div>
      )}

      {!parsed && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-4">
            {/* Deliberately not `disabled`: a dead button with a not-allowed
                cursor gives no reason. This stays clickable and explains. */}
            <Button onClick={analyse} loading={busy} leftIcon={<Sparkles size={15} />}>
              Analyse my work
            </Button>

            {tooShort && (
              <p className="font-mono text-[11px] text-faint">
                {remaining} more character{remaining === 1 ? '' : 's'} needed
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profile, setProfile] = useState<ProviderTargetingProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [lastRun, setLastRun] = useState<DiscoverySummary | null>(null);

  const loadProfile = useCallback(async () => {
    setLoadingProfile(true);
    try {
      setProfile(await profileService.get());
    } catch {
      setProfile(null);
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const loadLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const { items } = await leadService.list({ pageSize: 12 });
      setLeads(items);
    } catch {
      setLeads([]);
    } finally {
      setLoadingLeads(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
    void loadLeads();
  }, [loadProfile, loadLeads]);

  const handleResults = (fresh: Lead[], summary: DiscoverySummary) => {
    setLastRun(summary);
    // Newest first, so what just came back sits at the top of the list.
    setLeads((existing) => [...fresh, ...existing]);
  };

  const firstName = user?.name?.split(' ')[0] ?? 'there';
  // Readiness comes from niches, not the older single-profile record.
  // Discovery scores against a niche, so that is the thing that has to exist —
  // and creating one through the switcher does not touch ProviderProfile, which
  // previously left this page insisting on setup that had already been done.
  const niches = useQuery({ queryKey: ['niches'], queryFn: nicheService.list });
  const hasNiche = (niches.data?.length ?? 0) > 0;
  const ready = hasNiche || Boolean(profile?.isReady);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Dashboard"
        title={`${getGreeting()}, ${firstName}`}
        subtitle="Choose a market, run an analysis, and work the list that comes back."
        action={
          leads.length > 0 ? (
            <Button variant="secondary" onClick={() => navigate(ROUTES.OPPORTUNITIES)}>
              All leads
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-8">
        {!loadingProfile && !niches.isLoading && !ready && <ProfileSetup onSaved={loadProfile} />}

        {/* Shown once there is at least one line of work: until then the setup
            panel above is the way in, and two "describe your work" forms on one
            screen would be confusing. */}
        {!loadingProfile && ready && <NicheSwitcher onChange={loadProfile} />}

        {!loadingProfile && (
          <AnalysePanel ready={ready} onResults={handleResults} />
        )}

        <section>
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-chalk">
              {lastRun ? 'Your leads' : 'Saved leads'}
            </h2>
            {leads.length > 0 && (
              <span className="font-mono text-[10px] tracking-[0.14em] text-faint uppercase">
                {leads.length} shown
              </span>
            )}
          </div>

          {loadingLeads ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : leads.length === 0 ? (
            <EmptyState
              title="No leads yet"
              description={
                ready
                  ? 'Pick an area and a business type above, then run an analysis.'
                  : 'Describe what you do first, then run your first analysis.'
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {leads.map((lead) => (
                <LeadCard
                  key={lead.id}
                  lead={lead}
                  onOpen={(l) => navigate(ROUTES.OPPORTUNITY_DETAIL(l.id))}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
