// ─── Settings ─────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { Bell, ChevronRight, Shield, Sliders, User } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card, CardHeader } from '@/components/ui/Card';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}

function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-line py-4 last:border-0">
      <div>
        <p className="text-[13.5px] font-medium text-chalk">{label}</p>
        {description && <p className="mt-1 text-[12px] leading-relaxed text-slate">{description}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors duration-200',
          'focus-visible:ring-2 focus-visible:ring-chalk/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ink focus-visible:outline-none',
          checked ? 'border-chalk bg-chalk' : 'border-line-strong bg-elevated'
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 size-3.5 -translate-y-1/2 rounded-full transition-all duration-200',
            checked ? 'left-[18px] bg-ink' : 'left-0.5 bg-slate'
          )}
        />
      </button>
    </div>
  );
}

export function Settings() {
  const { user, logout } = useAuth();

  const [notifications, setNotifications] = useState({
    newOpportunities: true,
    highMatch: true,
    weeklyDigest: false,
    email: true,
  });

  const [preferences, setPreferences] = useState({
    autoSaveHighMatch: false,
    prioritiseLowCompetition: true,
    hideViewed: false,
  });

  return (
    <PageContainer maxWidth="md">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        subtitle="Control what ClientRadar tells you about, and how results are prioritised."
      />

      <div className="space-y-6">
        <Card padding="lg">
          <CardHeader title="Account" icon={<User size={15} />} />
          <dl>
            {[
              { term: 'Name', value: user?.name ?? '—' },
              { term: 'Email', value: user?.email ?? '—' },
              { term: 'Member since', value: 'August 2025' },
            ].map((item) => (
              <div
                key={item.term}
                className="flex items-baseline justify-between gap-4 border-b border-line py-3.5 last:border-0"
              >
                <dt className="text-[13px] text-slate">{item.term}</dt>
                <dd className="text-[13px] text-chalk">{item.value}</dd>
              </div>
            ))}
          </dl>
          <button
            onClick={logout}
            className="mt-6 cursor-pointer text-[13px] text-ash underline-offset-4 transition-colors hover:text-chalk hover:underline"
          >
            Sign out of ClientRadar
          </button>
        </Card>

        <Card padding="lg">
          <CardHeader title="Notifications" icon={<Bell size={15} />} />
          <Toggle
            label="New opportunities"
            description="When businesses matching your profile are detected"
            checked={notifications.newOpportunities}
            onChange={(v) => setNotifications((n) => ({ ...n, newOpportunities: v }))}
          />
          <Toggle
            label="High match alerts"
            description="Only for scores of 90 and above"
            checked={notifications.highMatch}
            onChange={(v) => setNotifications((n) => ({ ...n, highMatch: v }))}
          />
          <Toggle
            label="Weekly digest"
            description="A Monday summary instead of individual alerts"
            checked={notifications.weeklyDigest}
            onChange={(v) => setNotifications((n) => ({ ...n, weeklyDigest: v }))}
          />
          <Toggle
            label="Email notifications"
            description="Send the above by email as well as in-app"
            checked={notifications.email}
            onChange={(v) => setNotifications((n) => ({ ...n, email: v }))}
          />
        </Card>

        <Card padding="lg">
          <CardHeader title="Opportunity preferences" icon={<Sliders size={15} />} />
          <Toggle
            label="Auto-save high matches"
            description="Add anything scoring 85 or above to your shortlist automatically"
            checked={preferences.autoSaveHighMatch}
            onChange={(v) => setPreferences((p) => ({ ...p, autoSaveHighMatch: v }))}
          />
          <Toggle
            label="Prioritise low competition"
            description="Rank businesses with fewer visible providers higher"
            checked={preferences.prioritiseLowCompetition}
            onChange={(v) => setPreferences((p) => ({ ...p, prioritiseLowCompetition: v }))}
          />
          <Toggle
            label="Hide viewed opportunities"
            description="Remove anything you have already opened from the feed"
            checked={preferences.hideViewed}
            onChange={(v) => setPreferences((p) => ({ ...p, hideViewed: v }))}
          />
        </Card>

        <Card padding="lg">
          <CardHeader title="Security" icon={<Shield size={15} />} />
          {['Change password', 'Two-factor authentication', 'Connected accounts'].map((item) => (
            <button
              key={item}
              className="flex w-full cursor-pointer items-center justify-between border-b border-line py-4 text-[13.5px] text-chalk transition-colors last:border-0 hover:text-ash"
            >
              {item}
              <ChevronRight size={15} className="text-faint" />
            </button>
          ))}
        </Card>

        <p className="text-center font-mono text-[10px] tracking-[0.16em] text-faint uppercase">
          ClientRadar v1.0.0 · beta
        </p>
      </div>
    </PageContainer>
  );
}
