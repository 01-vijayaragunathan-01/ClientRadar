// ─── Admin ────────────────────────────────────────────────────────────────────
// Operational screen: platform totals, the account list, and live control of
// the AI model. The API enforces access independently of this page — the route
// guard only decides whether to bother rendering it.

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, RefreshCw, X } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { adminService, type ModelTestResult } from '@/services/adminService';
import { apiErrorMessage } from '@/services/leadService';
import { formatDate } from '@/lib/utils';

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-panel px-5 py-6">
      <p className="font-mono text-[9px] tracking-[0.18em] text-slate uppercase">{label}</p>
      <p className="mt-3 font-display text-[1.9rem] leading-none font-semibold tracking-[-0.04em] text-chalk tabular-nums">
        {value}
      </p>
    </div>
  );
}

export function Admin() {
  const queryClient = useQueryClient();

  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: adminService.overview });
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: adminService.users });
  const ai = useQuery({ queryKey: ['admin', 'ai'], queryFn: adminService.aiSettings });

  const [model, setModel] = useState('');
  const [fallbacks, setFallbacks] = useState('');
  const [test, setTest] = useState<ModelTestResult | null>(null);
  const [error, setError] = useState('');

  // Seed the inputs once the saved values arrive, without clobbering edits in
  // progress on a background refetch.
  useEffect(() => {
    if (!ai.data) return;
    setModel((current) => current || ai.data.model);
    setFallbacks((current) => current || ai.data.fallbacks);
  }, [ai.data]);

  const save = useMutation({
    mutationFn: () => adminService.updateAi(model.trim(), fallbacks.trim()),
    onSuccess: () => {
      setError('');
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (e) => setError(apiErrorMessage(e, 'Could not save the model.')),
  });

  const runTest = useMutation({
    mutationFn: (id: string) => adminService.testModel(id),
    onSuccess: (result) => {
      setTest(result);
      setError('');
    },
    onError: (e) => setError(apiErrorMessage(e, 'The test call failed.')),
  });

  const stats = overview.data?.stats;

  return (
    <PageContainer maxWidth="lg">
      <PageHeader
        eyebrow="Admin"
        title="Platform"
        subtitle="Accounts, totals, and the language model the app runs on."
        action={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => queryClient.invalidateQueries({ queryKey: ['admin'] })}
          >
            Refresh
          </Button>
        }
      />

      {/* Totals */}
      <div className="mb-10 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
        <Stat label="Users" value={stats?.users ?? '—'} />
        <Stat label="Lines of work" value={stats?.niches ?? '—'} />
        <Stat label="Leads" value={stats?.leads ?? '—'} />
        <Stat label="Businesses" value={stats?.businesses ?? '—'} />
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* AI model control */}
        <div className="lg:col-span-7">
          <Card padding="lg">
            <CardHeader
              title="Language model"
              subtitle="Saved to the database and applied on the next call — no redeploy."
            />

            {ai.data && !ai.data.configured && (
              <p className="mb-5 rounded-xl border border-chalk/25 bg-chalk/5 px-4 py-3 text-[12.5px] text-chalk">
                No OpenRouter API key is set. Add OPENROUTER_API_KEY to the server environment;
                until then profile parsing uses the keyword fallback.
              </p>
            )}

            <div className="space-y-5">
              <Input
                label="Primary model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="nvidia/nemotron-3-super-120b-a12b:free"
                hint="Paste any OpenRouter model id. Ids ending in :free cost nothing."
              />
              <Input
                label="Fallbacks (comma separated)"
                value={fallbacks}
                onChange={(e) => setFallbacks(e.target.value)}
                placeholder="openai/gpt-oss-20b:free"
                hint="Tried in order when the primary model fails or is withdrawn."
              />
            </div>

            {error && (
              <p role="alert" className="mt-4 text-[12.5px] text-chalk">
                {error}
              </p>
            )}

            {test && (
              <div className="mt-5 rounded-xl border border-line bg-raised px-4 py-3">
                <p className="flex items-center gap-2 text-[12.5px] text-chalk">
                  {test.ok ? <Check size={13} /> : <X size={13} />}
                  {test.ok ? 'Responded' : 'Failed'} in {test.latencyMs} ms
                </p>
                <p className="mt-1.5 font-mono text-[11px] break-all text-slate">
                  {test.error ?? test.reply}
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Button onClick={() => save.mutate()} loading={save.isPending}>
                {save.isSuccess ? 'Saved' : 'Save model'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => runTest.mutate(model.trim())}
                loading={runTest.isPending}
                disabled={!model.trim()}
              >
                Test this model
              </Button>
            </div>

            {ai.data && (
              <p className="mt-6 border-t border-line pt-4 font-mono text-[10px] leading-relaxed text-faint">
                ACTIVE CHAIN: {ai.data.modelChain.join('  →  ')}
              </p>
            )}
          </Card>
        </div>

        {/* Free model catalogue */}
        <div className="lg:col-span-5">
          <Card padding="lg">
            <CardHeader
              title="Free models"
              subtitle="Live from OpenRouter. Click to load one into the field."
            />
            {ai.data?.catalogueError ? (
              <p className="text-[12.5px] text-slate">
                Could not reach the catalogue ({ai.data.catalogueError}). Type a model id by hand.
              </p>
            ) : (
              <ul className="max-h-80 space-y-1 overflow-y-auto">
                {ai.data?.freeModels.map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => setModel(m.id)}
                      className="w-full cursor-pointer rounded-lg px-2 py-2 text-left transition-colors hover:bg-raised"
                    >
                      <span className="block truncate font-mono text-[11px] text-chalk">{m.id}</span>
                      <span className="font-mono text-[10px] text-faint">
                        {m.contextLength.toLocaleString()} ctx
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Accounts */}
      <div className="mt-10">
        <Card padding="lg">
          <CardHeader title="Accounts" subtitle={`${users.data?.length ?? 0} registered`} />

          {users.data && users.data.length === 0 ? (
            <EmptyState title="No accounts yet" />
          ) : (
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left">
                <thead>
                  <tr className="border-b border-line">
                    {['User', 'Joined', 'Lines', 'Leads'].map((h) => (
                      <th
                        key={h}
                        className="px-2 pb-3 font-mono text-[9px] tracking-[0.16em] text-faint uppercase"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.data?.map((u) => (
                    <tr key={u.id} className="border-b border-line last:border-0">
                      <td className="px-2 py-3.5">
                        <span className="flex items-center gap-2">
                          <span className="text-[13px] text-chalk">{u.name}</span>
                          {u.isAdmin && (
                            <span className="rounded-full border border-chalk px-2 py-0.5 font-mono text-[9px] text-chalk uppercase">
                              admin
                            </span>
                          )}
                        </span>
                        <span className="block text-[11.5px] text-slate">{u.email}</span>
                      </td>
                      <td className="px-2 py-3.5 text-[12px] whitespace-nowrap text-slate">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-2 py-3.5 font-mono text-[12px] text-ash tabular-nums">
                        {u.nicheCount}
                      </td>
                      <td className="px-2 py-3.5 font-mono text-[12px] text-ash tabular-nums">
                        {u.leadCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </PageContainer>
  );
}
