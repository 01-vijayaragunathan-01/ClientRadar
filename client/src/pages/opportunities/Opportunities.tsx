// ─── Opportunities ────────────────────────────────────────────────────────────
// Everything this account has discovered so far, newest search first. Leads are
// created on the Find leads screen; this is where they are worked.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Radar } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { LeadCard } from '@/components/leads/LeadCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { leadService } from '@/services/leadService';
import { ROUTES } from '@/constants/routes';
import type { BusinessCategory, Lead, LeadStatus } from '@/types/lead';

const STATUS_OPTIONS = [
  { value: '', label: 'Any stage' },
  { value: 'new', label: 'New' },
  { value: 'saved', label: 'Saved' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'not_interested', label: 'Not interested' },
  { value: 'converted', label: 'Converted' },
];

const SCORE_OPTIONS = [
  { value: '0', label: 'Any score' },
  { value: '60', label: '60 and above' },
  { value: '75', label: '75 and above' },
  { value: '85', label: '85 and above' },
];

const PAGE_SIZE = 20;

export function Opportunities() {
  const navigate = useNavigate();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<LeadStatus | ''>('');
  const [category, setCategory] = useState('');
  const [minScore, setMinScore] = useState('0');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);

  useEffect(() => {
    leadService.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await leadService.list({
        page,
        pageSize: PAGE_SIZE,
        search: search.trim() || undefined,
        status: status || undefined,
        category: category || undefined,
        minScore: Number(minScore) || undefined,
      });
      setLeads(result.items);
      setTotal(result.pagination.total);
      setTotalPages(result.pagination.totalPages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, category, minScore]);

  // Debounced so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  // Any filter change invalidates the current page number.
  useEffect(() => {
    setPage(1);
  }, [search, status, category, minScore]);

  const categoryOptions = useMemo(
    () => [{ value: '', label: 'All types' }, ...categories.map((c) => ({ value: c.id, label: c.label }))],
    [categories]
  );

  const changeStatus = async (id: string, next: LeadStatus) => {
    setStatusBusy(true);
    try {
      const updated = await leadService.updateStatus(id, next);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStatusBusy(false);
    }
  };

  const filtersActive = Boolean(search || status || category || Number(minScore) > 0);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Pipeline"
        title="Opportunities"
        subtitle={`${total} ${total === 1 ? 'lead' : 'leads'} discovered so far, ranked by match score.`}
        action={
          <Button onClick={() => navigate(ROUTES.FIND_LEADS)} leftIcon={<Radar size={15} />}>
            Find more
          </Button>
        }
      />

      <Card padding="lg" className="mb-8">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Input
              label="Search"
              placeholder="Business name, address or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="lg:col-span-3">
            <Select
              label="Business type"
              options={categoryOptions}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              label="Stage"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus | '')}
            />
          </div>
          <div className="lg:col-span-2">
            <Select
              label="Min score"
              options={SCORE_OPTIONS}
              value={minScore}
              onChange={(e) => setMinScore(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorState description={error} onRetry={load} />
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon={<Compass size={22} />}
          title={filtersActive ? 'Nothing matches these filters' : 'No leads yet'}
          description={
            filtersActive
              ? 'Loosen the filters, or run a search in a different area.'
              : 'Run your first search and the businesses you find will collect here.'
          }
          action={
            <Button onClick={() => navigate(ROUTES.FIND_LEADS)}>
              {filtersActive ? 'Find more leads' : 'Find your first leads'}
            </Button>
          }
        />
      ) : (
        <>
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

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="font-mono text-[11px] tracking-wide text-slate">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </PageContainer>
  );
}
