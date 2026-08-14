// ─── Edit Profile ─────────────────────────────────────────────────────────────

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Check, Save } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/layout/PageContainer';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useProfile } from '@/hooks/useProfile';
import { ROUTES } from '@/constants/routes';
import { INDUSTRIES } from '@/constants/industries';
import { PROFESSIONAL_TYPES, RADIUS_OPTIONS, SERVICES } from '@/constants/services';

const editSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name'),
    professionalType: z.string().optional(),
    description: z.string().optional(),
    city: z.string().min(1, 'City is required'),
    radius: z.number(),
    // Number inputs hand back strings; they are validated as text and converted
    // once, on submit, so the form state and the DOM never disagree.
    budgetMin: z
      .string()
      .min(1, 'Enter a minimum budget')
      .refine((v) => Number(v) >= 0, 'Budget cannot be negative'),
    budgetMax: z
      .string()
      .min(1, 'Enter a maximum budget')
      .refine((v) => Number(v) >= 0, 'Budget cannot be negative'),
    availability: z.enum(['available_now', 'available_this_week', 'busy', 'accepting_future']),
  })
  .refine((data) => Number(data.budgetMax) >= Number(data.budgetMin), {
    message: 'Maximum budget must be at least the minimum',
    path: ['budgetMax'],
  });

type EditForm = z.infer<typeof editSchema>;

const AVAILABILITY_OPTIONS = [
  { value: 'available_now', label: 'Available now' },
  { value: 'available_this_week', label: 'Available this week' },
  { value: 'busy', label: 'Currently busy' },
  { value: 'accepting_future', label: 'Accepting future projects' },
];

function ChipGroup({
  options,
  selected,
  onChange,
}: {
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (value: string[]) => void;
}) {
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Chip
          key={option.id}
          active={selected.includes(option.id)}
          onClick={() => toggle(option.id)}
          size="sm"
        >
          {option.label}
        </Chip>
      ))}
    </div>
  );
}

export function EditProfile() {
  const navigate = useNavigate();
  const { profile, updateProfile } = useProfile();
  const [saved, setSaved] = useState(false);
  const [industries, setIndustries] = useState<string[]>(profile.targetIndustries);
  const [services, setServices] = useState<string[]>(profile.services);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      name: profile.name,
      professionalType: profile.professionalType,
      description: profile.description,
      city: profile.location.city,
      radius: profile.location.radius,
      budgetMin: String(profile.budget.min),
      budgetMax: String(profile.budget.max),
      availability: profile.availability,
    },
  });

  const onSubmit = (data: EditForm) => {
    updateProfile({
      name: data.name,
      professionalType: data.professionalType ?? '',
      description: data.description ?? '',
      services,
      targetIndustries: industries,
      location: { ...profile.location, city: data.city, radius: data.radius },
      budget: { min: Number(data.budgetMin), max: Number(data.budgetMax), currency: 'INR' },
      availability: data.availability,
    });
    setSaved(true);
    setTimeout(() => navigate(ROUTES.PROFILE), 700);
  };

  return (
    <PageContainer maxWidth="lg">
      <PageHeader
        eyebrow="Account"
        title="Edit profile"
        subtitle="Changes take effect the next time opportunities are scored."
        action={
          <button
            onClick={() => navigate(-1)}
            className="flex cursor-pointer items-center gap-2 text-[13px] text-ash transition-colors hover:text-chalk"
          >
            <ArrowLeft size={14} />
            Cancel
          </button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <Card padding="lg">
          <CardHeader title="Basics" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Full name" error={errors.name?.message} {...register('name')} />
            <Select
              label="Professional type"
              options={PROFESSIONAL_TYPES.map((t) => ({ value: t.id, label: t.label }))}
              placeholder="Select a type"
              {...register('professionalType')}
            />
          </div>
          <div className="mt-5">
            <Textarea
              label="How you describe your work"
              rows={4}
              placeholder="Describe your services, who you serve, and where."
              hint="This is the text the AI profile parser reads."
              {...register('description')}
            />
          </div>
        </Card>

        <Card padding="lg">
          <CardHeader title="Services" subtitle="Matched against gaps detected in each business" />
          <ChipGroup
            options={SERVICES.map((s) => ({ id: s.id, label: s.label }))}
            selected={services}
            onChange={setServices}
          />
        </Card>

        <Card padding="lg">
          <CardHeader title="Target industries" subtitle="Worth 25% of every match score" />
          <ChipGroup options={INDUSTRIES} selected={industries} onChange={setIndustries} />
        </Card>

        <Card padding="lg">
          <CardHeader title="Location and radius" />
          <div className="max-w-sm">
            <Input label="City" placeholder="Chennai" error={errors.city?.message} {...register('city')} />
          </div>
          <div className="mt-6">
            <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-slate uppercase">
              Service radius
            </p>
            <Controller
              control={control}
              name="radius"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {RADIUS_OPTIONS.map((option) => (
                    <Chip
                      key={option.value}
                      size="sm"
                      active={field.value === option.value}
                      onClick={() => field.onChange(option.value)}
                    >
                      {option.label}
                    </Chip>
                  ))}
                </div>
              )}
            />
          </div>
        </Card>

        <Card padding="lg">
          <CardHeader title="Budget and availability" />
          <div className="grid gap-5 sm:grid-cols-3">
            <Input
              label="Minimum (₹)"
              type="number"
              min={0}
              error={errors.budgetMin?.message}
              {...register('budgetMin')}
            />
            <Input
              label="Maximum (₹)"
              type="number"
              min={0}
              error={errors.budgetMax?.message}
              {...register('budgetMax')}
            />
            <Select label="Availability" options={AVAILABILITY_OPTIONS} {...register('availability')} />
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate(ROUTES.PROFILE)}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={isSubmitting}
            leftIcon={saved ? <Check size={15} /> : <Save size={15} />}
          >
            {saved ? 'Saved' : 'Save changes'}
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
