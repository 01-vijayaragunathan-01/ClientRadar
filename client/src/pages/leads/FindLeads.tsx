// ─── Find Leads ───────────────────────────────────────────────────────────────
// The main working screen: describe yourself once, then pull ranked leads for
// any area and category. Every search returns businesses this account has never
// been shown before.

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Sparkles } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { LeadCard } from '@/components/leads/LeadCard';
import { leadService } from '@/services/leadService';
import type {
  BusinessCategory,
  DiscoverySummary,
  Lead,
  LeadStatus,
  ParseProfileResponse,
  ProviderTargetingProfile,
} from '@/types/lead';

const COUNT_OPTIONS = [5, 10, 15, 25, 40].map((n) => ({
  value: String(n),
  label: `${n} leads`,
}));

/** Suggested areas — free text is still accepted, these are just shortcuts. */
const AREA_SUGGESTIONS = ['Madurai', 'Chennai', 'Coimbatore', 'Trichy', 'Salem', 'Bengaluru'];

export function FindLeads() {
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [profile, setProfile] = useState<ProviderTargetingProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [area, setArea] = useState('Madurai');
  const [category, setCategory] = useState('restaurant');
  const [count, setCount] = useState('10');

  const [searching, setSearching] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [summary, setSummary] = useState<DiscoverySummary | null>(null);
  const [error, setError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([leadService.categories(), leadService.getProfile()])
      .then(([cats, prof]) => {
        if (cancelled) return;
        setCategories(cats);
        setProfile(prof);
      })
      .catch((e: Error) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setProfileLoading(false));

    return () => {
      cancelled = true;
    };
  }, []);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.label })),
    [categories]
  );

  const runSearch = async () => {
    setSearching(true);
    setError('');
    try {
      const result = await leadService.discover({
        area: area.trim(),
        category,
        count: Number(count),
      });
      setLeads(result.leads);
      setSummary(result.summary);
    } catch (e) {
      setError((e as Error).message);
      setLeads([]);
      setSummary(null);
    } finally {
      setSearching(false);
    }
  };

  const changeStatus = async (id: string, status: LeadStatus) => {
    setStatusBusy(true);
    try {
      const updated = await leadService.updateStatus(id, status);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStatusBusy(false);
    }
  };

  if (profileLoading) {
    return (
      <PageContainer>
        <PageHeader eyebrow="Discover" title="Find leads" />
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </PageContainer>
    );
  }

  // Nothing can be scored until we know what the provider sells, so setup is
  // the whole screen rather than a dismissible banner.
  if (!profile?.isReady) {
    return (
      <PageContainer maxWidth="md">
        <PageHeader
          eyebrow="Setup"
          title="Tell us what you do"
          subtitle="One paragraph. We turn it into the services and industries your leads are scored against."
        />
        <ProfileSetup onSaved={setProfile} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Discover"
        title="Find leads"
        subtitle="Pick an area and a business type. Every search returns businesses you have not seen before."
      />

      {/* Search controls */}
      <Card padding="lg" className="mb-8">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Input
              label="Area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Madurai, or T. Nagar Chennai"
              leftIcon={<Search size={15} />}
            />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {AREA_SUGGESTIONS.map((suggestion) => (
                <Chip
                  key={suggestion}
                  size="sm"
                  active={area.trim().toLowerCase() === suggestion.toLowerCase()}
                  onClick={() => setArea(suggestion)}
                >
                  {suggestion}
                </Chip>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <Select
              label="Business type"
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <div className="lg:col-span-3">
            <Select
              label="How many"
              options={COUNT_OPTIONS}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
          <p className="max-w-md text-[12px] leading-relaxed text-slate">
            Searching live map data takes a few seconds. Results are matched against your services:{' '}
            <span className="text-ash">{profile.services.join(', ')}</span>.
          </p>
          <Button
            onClick={runSearch}
            loading={searching}
            disabled={area.trim().length < 2}
            leftIcon={searching ? undefined : <Sparkles size={15} />}
          >
            {searching ? 'Searching…' : 'Find leads'}
          </Button>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="mb-8 rounded-2xl border border-chalk/25 bg-chalk/5 px-5 py-4 text-[13px] text-chalk"
        >
          {error}
        </div>
      )}

      {searching && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {!searching && summary && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-line bg-panel px-5 py-4 font-mono text-[11px] tracking-wide text-slate">
            <span className="text-chalk">
              {summary.created} new {summary.created === 1 ? 'lead' : 'leads'}
            </span>
            <span>{summary.scanned} scanned</span>
            {summary.alreadySeen > 0 && <span>{summary.alreadySeen} already seen, skipped</span>}
            <span className="truncate">{summary.area}</span>
          </div>

          {leads.length === 0 ? (
            <EmptyState
              icon={<Search size={22} />}
              title="No new leads this time"
              description={
                summary.alreadySeen > 0
                  ? `All ${summary.scanned} businesses found here have already been shown to you. Try another area or a different business type.`
                  : 'Nothing in this area matched the services on your profile. Try a different business type.'
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {leads.map((lead) => (
                <LeadCard
                  key={lead.id}
                  lead={lead}
                  onStatusChange={changeStatus}
                  busy={statusBusy}
                />
              ))}
            </div>
          )}
        </>
      )}

      {!searching && !summary && !error && (
        <EmptyState
          icon={<Sparkles size={22} />}
          title="Ready when you are"
          description="Choose an area and a business type, then run a search. Results are saved to your leads list."
        />
      )}
    </PageContainer>
  );
}

// ─── Profile setup ────────────────────────────────────────────────────────────

function ProfileSetup({ onSaved }: { onSaved: (profile: ProviderTargetingProfile) => void }) {
  const [description, setDescription] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<ParseProfileResponse | null>(null);
  const [error, setError] = useState('');

  const analyse = async () => {
    setParsing(true);
    setError('');
    try {
      setResult(await leadService.parseProfile(description));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setParsing(false);
    }
  };

  const save = async () => {
    if (!result) return;
    setSaving(true);
    setError('');
    try {
      await leadService.saveProfile(description, result.profile);
      const saved = await leadService.getProfile();
      if (saved) onSaved(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = (key: 'services' | 'targetIndustries', value: string) => {
    if (!result) return;
    const current = result.profile[key];
    setResult({
      ...result,
      profile: {
        ...result.profile,
        [key]: current.includes(value)
          ? current.filter((v) => v !== value)
          : [...current, value],
      },
    });
  };

  return (
    <div className="space-y-6">
      <Card padding="lg">
        <Textarea
          label="What do you offer?"
          rows={6}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="I build websites for restaurants and cafes in Madurai. I set up online menus, booking systems and WhatsApp ordering. My projects usually run ₹20,000 to ₹60,000 and I travel up to 25 km."
          hint="Mention your services, the businesses you want, your city and your budget."
        />
        <div className="mt-5 flex justify-end">
          <Button
            onClick={analyse}
            loading={parsing}
            disabled={description.trim().length < 20}
            leftIcon={parsing ? undefined : <Sparkles size={15} />}
          >
            {parsing ? 'Reading…' : 'Analyse my services'}
          </Button>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-chalk/25 bg-chalk/5 px-5 py-4 text-[13px] text-chalk"
        >
          {error}
        </div>
      )}

      {result && (
        <Card padding="lg">
          <CardHeader
            title="Check this before we use it"
            subtitle={
              result.source === 'ai'
                ? 'Extracted by AI. Nothing is scored until you confirm.'
                : 'Extracted automatically without AI. Nothing is scored until you confirm.'
            }
          />

          {result.warning && (
            <p className="mb-6 rounded-xl border border-line bg-raised px-4 py-3 text-[12.5px] leading-relaxed text-ash">
              <Loader2 size={12} className="mr-2 inline" />
              {result.warning}
            </p>
          )}

          <div className="space-y-6">
            <div>
              <p className="mb-3 font-mono text-[10px] tracking-[0.16em] text-slate uppercase">
                Services you sell
              </p>
              <div className="flex flex-wrap gap-2">
                {result.profile.services.map((service) => (
                  <Chip
                    key={service}
                    size="sm"
                    active
                    onClick={() => toggle('services', service)}
                  >
                    {service.replace(/_/g, ' ')}
                  </Chip>
                ))}
                {result.profile.services.length === 0 && (
                  <p className="text-[13px] text-slate">
                    None detected — go back and mention what you actually do.
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className="mb-3 font-mono text-[10px] tracking-[0.16em] text-slate uppercase">
                Industries you target
              </p>
              <div className="flex flex-wrap gap-2">
                {result.profile.targetIndustries.length > 0 ? (
                  result.profile.targetIndustries.map((industry) => (
                    <Chip
                      key={industry}
                      size="sm"
                      active
                      onClick={() => toggle('targetIndustries', industry)}
                    >
                      {industry.replace(/_/g, ' ')}
                    </Chip>
                  ))
                ) : (
                  <p className="text-[13px] text-slate">
                    None detected — you will be matched across all industries.
                  </p>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-5 border-t border-line pt-5 sm:grid-cols-4">
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Role
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {result.profile.professionalType}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  City
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {result.profile.location.city || 'Not detected'}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Radius
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {result.profile.location.radiusKm} km
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Budget
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {result.profile.budget.max > 0
                    ? `₹${result.profile.budget.min.toLocaleString('en-IN')} – ₹${result.profile.budget.max.toLocaleString('en-IN')}`
                    : 'Not detected'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex justify-end gap-3 border-t border-line pt-6">
            <Button variant="ghost" onClick={() => setResult(null)}>
              Start over
            </Button>
            <Button
              onClick={save}
              loading={saving}
              disabled={result.profile.services.length === 0}
            >
              Confirm and start finding leads
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
