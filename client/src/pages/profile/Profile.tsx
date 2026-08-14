// ─── Profile ──────────────────────────────────────────────────────────────────

import { useNavigate } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { Chip } from '@/components/ui/Chip';
import { Avatar } from '@/components/ui/Avatar';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';
import { formatINR } from '@/lib/utils';
import { INDUSTRIES } from '@/constants/industries';
import { RADIUS_OPTIONS, SERVICES } from '@/constants/services';

const AVAILABILITY_LABELS: Record<string, string> = {
  available_now: 'Available now',
  available_this_week: 'Available this week',
  busy: 'Currently busy',
  accepting_future: 'Accepting future projects',
};

export function Profile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile } = useProfile();

  const industryLabels = profile.targetIndustries.map(
    (id) => INDUSTRIES.find((i) => i.id === id)?.label ?? id
  );
  const serviceLabels = profile.services.map(
    (id) => SERVICES.find((s) => s.id === id)?.label ?? id
  );
  const radiusLabel =
    RADIUS_OPTIONS.find((r) => r.value === profile.location.radius)?.label ??
    `${profile.location.radius} km`;

  return (
    <PageContainer maxWidth="lg">
      <PageHeader
        eyebrow="Account"
        title="Your profile"
        subtitle="These inputs drive every match score. Keeping them accurate keeps the ranking honest."
        action={
          <Button leftIcon={<Pencil size={14} />} onClick={() => navigate(ROUTES.PROFILE_EDIT)}>
            Edit profile
          </Button>
        }
      />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Identity */}
        <div className="space-y-6 lg:col-span-4">
          <Card padding="lg">
            <div className="flex items-center gap-4">
              <Avatar name={user?.name ?? profile.name} size="lg" />
              <div className="min-w-0">
                <h2 className="truncate font-display text-[17px] font-semibold tracking-[-0.02em] text-chalk">
                  {profile.name}
                </h2>
                <p className="mt-0.5 truncate text-[12.5px] text-slate">
                  {profile.professionalType}
                </p>
              </div>
            </div>

            <div className="mt-7 border-t border-line pt-6">
              <p className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                Availability
              </p>
              <p className="mt-2 text-[13.5px] text-chalk">
                {AVAILABILITY_LABELS[profile.availability] ?? profile.availability}
              </p>
            </div>
          </Card>

          <Card padding="lg">
            <CardHeader title="Profile completeness" />
            <Progress value={profile.completeness} showLabel size="lg" />
            {profile.completeness < 100 && (
              <p className="mt-5 text-[12px] leading-relaxed text-slate">
                Each missing field widens the search. Completing your profile narrows results to
                businesses you can actually serve.
              </p>
            )}
          </Card>

          <Card padding="lg">
            <CardHeader title="Where you work" />
            <dl className="space-y-4">
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Base
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {profile.location.city}, {profile.location.state}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Service radius
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">{radiusLabel}</dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] tracking-[0.16em] text-faint uppercase">
                  Project range
                </dt>
                <dd className="mt-1.5 text-[13.5px] text-chalk">
                  {formatINR(profile.budget.min)} – {formatINR(profile.budget.max)}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        {/* Details */}
        <div className="space-y-6 lg:col-span-8">
          {profile.description && (
            <Card padding="lg">
              <CardHeader title="How you describe your work" />
              <p className="text-[14.5px] leading-relaxed text-ash">{profile.description}</p>
            </Card>
          )}

          <Card padding="lg">
            <CardHeader title="Services" subtitle="Matched against detected gaps in each business" />
            {serviceLabels.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {serviceLabels.map((service) => (
                  <Chip key={service} size="sm">
                    {service}
                  </Chip>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-slate">No services added yet.</p>
            )}
          </Card>

          <Card padding="lg">
            <CardHeader title="Target industries" subtitle="Worth 25% of every match score" />
            {industryLabels.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {industryLabels.map((industry) => (
                  <Chip key={industry} size="sm">
                    {industry}
                  </Chip>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-slate">No industries selected yet.</p>
            )}
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
