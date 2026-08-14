// ─── Opportunity Details ──────────────────────────────────────────────────────

import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookmarkCheck, MapPin, Phone, Star } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { ScoreRing } from '@/components/opportunities/ScoreRing';
import { ScoreBreakdown } from '@/components/opportunities/ScoreBreakdown';
import { DigitalPresence } from '@/components/opportunities/DigitalPresence';
import { CompetitionMeter } from '@/components/opportunities/CompetitionMeter';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { useOpportunities } from '@/hooks/useOpportunities';
import { ROUTES } from '@/constants/routes';
import { cn, formatDate } from '@/lib/utils';
import type { OpportunityStatus } from '@/types/opportunity';

const SAVED_STATUSES: OpportunityStatus[] = [
  'saved',
  'contacted',
  'interested',
  'not_interested',
  'converted',
];

const STATUS_ACTIONS: { status: OpportunityStatus; label: string }[] = [
  { status: 'contacted', label: 'Contacted' },
  { status: 'interested', label: 'Interested' },
  { status: 'not_interested', label: 'Not interested' },
  { status: 'converted', label: 'Converted' },
];

export function OpportunityDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getById, updateOpportunityStatus } = useOpportunities();

  const opportunity = id ? getById(id) : undefined;

  if (!opportunity) {
    return (
      <PageContainer maxWidth="lg">
        <EmptyState
          title="Opportunity not found"
          description="This opportunity may have been removed, or the link may be incorrect."
          action={
            <Button onClick={() => navigate(ROUTES.OPPORTUNITIES)}>Back to opportunities</Button>
          }
        />
      </PageContainer>
    );
  }

  const {
    business,
    matchScore,
    scoreBreakdown,
    reasons,
    potentialServices,
    competition,
    competitionNote,
    status,
    detectedAt,
  } = opportunity;

  const isSaved = SAVED_STATUSES.includes(status);

  return (
    <PageContainer maxWidth="lg">
      <div className="mb-8 flex items-center justify-between gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex cursor-pointer items-center gap-2 text-[13px] text-ash transition-colors hover:text-chalk"
        >
          <ArrowLeft size={15} />
          Back
        </button>

        <Button
          variant={isSaved ? 'secondary' : 'primary'}
          size="sm"
          leftIcon={isSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
          onClick={() => updateOpportunityStatus(opportunity.id, isSaved ? 'new' : 'saved')}
        >
          {isSaved ? 'Saved' : 'Save'}
        </Button>
      </div>

      {/* Business header */}
      <header className="mb-10 border-b border-line pb-9">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[2.2rem] leading-tight font-semibold tracking-[-0.035em] text-chalk sm:text-[2.6rem]">
            {business.name}
          </h1>
          {opportunity.isNew && <Badge variant="new">New</Badge>}
          {status !== 'new' && status !== 'saved' && (
            <Badge variant="success">{status.replace('_', ' ')}</Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px] text-slate">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} />
            {business.location}
          </span>
          <span>{business.category}</span>
          <span className="flex items-center gap-1.5">
            <Star size={12} className="fill-ash text-ash" />
            {business.rating} · {business.reviewCount.toLocaleString()} reviews
          </span>
          <span className="font-mono text-[11px] tracking-wide text-faint">
            Detected {formatDate(detectedAt)}
          </span>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-8">
          <Card padding="lg">
            <div className="flex flex-col items-start gap-9 sm:flex-row sm:items-center">
              <ScoreRing score={matchScore} size={132} strokeWidth={5} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-chalk">
                  Why this is an opportunity
                </h2>
                <ul className="mt-5 space-y-3">
                  {reasons.map((reason) => (
                    <li
                      key={reason.text}
                      className={cn(
                        'flex items-start gap-3 text-[13.5px] leading-relaxed',
                        reason.weight === 'high' ? 'text-chalk' : 'text-ash'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-2 size-1.5 shrink-0 rounded-full',
                          reason.weight === 'high' ? 'bg-chalk' : 'bg-slate'
                        )}
                      />
                      {reason.text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          <Card padding="lg">
            <CardHeader
              title="Digital presence"
              subtitle="Signals found in the available business data"
            />
            <DigitalPresence business={business} />
          </Card>

          <Card padding="lg">
            <CardHeader title="Business overview" />
            <p className="text-[14px] leading-relaxed text-ash">{business.description}</p>

            <dl className="mt-7 grid grid-cols-2 gap-6 border-t border-line pt-6 sm:grid-cols-4">
              {[
                { term: 'Category', value: business.category },
                { term: 'Location', value: business.location },
                { term: 'Rating', value: `${business.rating} / 5` },
                { term: 'Reviews', value: business.reviewCount.toLocaleString() },
              ].map((item) => (
                <div key={item.term}>
                  <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                    {item.term}
                  </dt>
                  <dd className="mt-1.5 text-[13.5px] text-chalk">{item.value}</dd>
                </div>
              ))}
            </dl>

            {(business.phone || business.address) && (
              <div className="mt-7 space-y-2.5 border-t border-line pt-6 text-[13px] text-ash">
                {business.phone && (
                  <p className="flex items-center gap-2.5">
                    <Phone size={13} className="text-slate" />
                    {business.phone}
                  </p>
                )}
                {business.address && (
                  <p className="flex items-start gap-2.5">
                    <MapPin size={13} className="mt-0.5 shrink-0 text-slate" />
                    {business.address}
                  </p>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6 lg:col-span-4">
          <Card padding="lg">
            <CardHeader title="Match breakdown" subtitle="Weighted factors behind the score" />
            <ScoreBreakdown breakdown={scoreBreakdown} />
          </Card>

          <Card padding="lg">
            <CardHeader title="Potential services" />
            <div className="flex flex-wrap gap-2">
              {potentialServices.map((service) => (
                <Chip key={service} size="sm">
                  {service}
                </Chip>
              ))}
            </div>
          </Card>

          <Card padding="lg">
            <CardHeader title="Competition" />
            <CompetitionMeter level={competition} />
            <p className="mt-4 text-[13px] leading-relaxed text-ash">{competitionNote}</p>
          </Card>

          <Card padding="lg">
            <CardHeader title="Track this opportunity" />
            <div className="flex flex-wrap gap-2">
              {STATUS_ACTIONS.map((action) => (
                <Chip
                  key={action.status}
                  size="sm"
                  active={status === action.status}
                  onClick={() => updateOpportunityStatus(opportunity.id, action.status)}
                >
                  {action.label}
                </Chip>
              ))}
            </div>
            <p className="mt-5 text-[12px] leading-relaxed text-slate">
              Status changes are saved to your shortlist and never shared with the business.
            </p>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
