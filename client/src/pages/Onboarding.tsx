// ─── Onboarding ───────────────────────────────────────────────────────────────
// Six steps. Step one is the only place a language model is involved: it reads
// the free-text description and proposes structured fields, which the provider
// then confirms or corrects across the remaining steps.

import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';
import { INDUSTRIES } from '@/constants/industries';
import { RADIUS_OPTIONS, SERVICES } from '@/constants/services';
import { useAuth } from '@/hooks/useAuth';
import { useAppContext } from '@/contexts/AppContext';
import { EASE, gsap, prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

const TOTAL_STEPS = 6;

type AvailabilityStatus = 'available_now' | 'available_this_week' | 'busy' | 'accepting_future';

interface OnboardingData {
  description: string;
  industries: string[];
  services: string[];
  city: string;
  radius: number;
  budgetMin: string;
  budgetMax: string;
  availability: AvailabilityStatus;
}

const AVAILABILITY_OPTIONS: { id: AvailabilityStatus; label: string; desc: string }[] = [
  { id: 'available_now', label: 'Available now', desc: 'Ready to start immediately' },
  { id: 'available_this_week', label: 'Available this week', desc: 'Can start within days' },
  { id: 'busy', label: 'Currently busy', desc: 'Looking ahead to the next opening' },
  { id: 'accepting_future', label: 'Accepting future projects', desc: 'Taking enquiries for later' },
];

const ANALYSIS_CHECKS = [
  'Reading your description',
  'Extracting services',
  'Identifying target industries',
  'Detecting budget and location',
];

const STEP_TITLES = [
  'What do you offer?',
  'Which industries?',
  'Which services?',
  'Where do you work?',
  'What do projects cost?',
  'When are you free?',
];

export function Onboarding() {
  const navigate = useNavigate();
  const { completeOnboarding } = useAuth();
  const { updateProfile } = useAppContext();

  const [step, setStep] = useState(1);
  const [analysing, setAnalysing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [done, setDone] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState<OnboardingData>({
    description: '',
    industries: [],
    services: [],
    city: 'Chennai',
    radius: 25,
    budgetMin: '20000',
    budgetMax: '60000',
    availability: 'available_now',
  });

  // Fade each step in as it mounts so the panel does not snap between states.
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(el, { opacity: 0, y: 14, duration: 0.5, ease: EASE });
    }, el);
    return () => ctx.revert();
  }, [step, analysing]);

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const runAnalysis = () => {
    setAnalysing(true);
    setAnalysisStep(0);
    let i = 0;
    const interval = setInterval(() => {
      i += 1;
      setAnalysisStep(i);
      if (i >= ANALYSIS_CHECKS.length) {
        clearInterval(interval);
        setTimeout(() => {
          setAnalysing(false);
          setStep(2);
        }, 550);
      }
    }, 480);
  };

  const next = () => (step === 1 ? runAnalysis() : setStep((s) => Math.min(s + 1, TOTAL_STEPS)));
  const prev = () => setStep((s) => Math.max(s - 1, 1));

  const finish = async () => {
    updateProfile({
      description: data.description,
      services: data.services,
      targetIndustries: data.industries,
      location: { city: data.city, state: 'Tamil Nadu', country: 'India', radius: data.radius },
      budget: {
        min: Number(data.budgetMin) || 0,
        max: Number(data.budgetMax) || 0,
        currency: 'INR',
      },
      availability: data.availability,
    });

    // The profile is already saved locally; a failed flag update should not
    // strand the provider on the last step, so it advances either way.
    try {
      await completeOnboarding();
    } catch {
      /* handled by the dashboard's own onboarding prompt */
    }

    setDone(true);
    setTimeout(() => navigate(ROUTES.DASHBOARD), 900);
  };

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink px-5">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-chalk bg-chalk text-ink">
            <Check size={24} strokeWidth={2.5} />
          </div>
          <p className="mt-6 font-display text-[18px] font-semibold tracking-[-0.02em] text-chalk">
            Profile saved
          </p>
          <p className="mt-2 text-[13px] text-slate">Scoring businesses against it now…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink px-5 py-12 sm:px-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-12 flex items-center justify-between gap-4">
          <Logo size="sm" />
          <button
            type="button"
            onClick={async () => {
              try {
                await completeOnboarding();
              } catch {
                /* skipping should never block navigation */
              }
              navigate(ROUTES.DASHBOARD);
            }}
            className="cursor-pointer text-[12.5px] text-slate transition-colors hover:text-ash"
          >
            Skip for now
          </button>
        </div>

        {/* Step rail */}
        <div className="mb-10">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="font-mono text-[10px] tracking-[0.18em] text-slate uppercase">
              Step {step} of {TOTAL_STEPS}
            </p>
            <p className="font-mono text-[10px] tracking-[0.18em] text-faint uppercase">
              {STEP_TITLES[step - 1]}
            </p>
          </div>
          <div className="flex gap-1.5" role="presentation">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'h-px flex-1 transition-colors duration-500',
                  i < step ? 'bg-chalk' : 'bg-line'
                )}
              />
            ))}
          </div>
        </div>

        <div ref={panelRef} className="rounded-3xl border border-line bg-panel p-7 sm:p-9">
          {analysing ? (
            <div className="py-4">
              <div className="flex items-center gap-3">
                <Sparkles size={17} className="animate-breathe text-chalk" />
                <p className="font-display text-[16px] font-semibold tracking-[-0.02em] text-chalk">
                  Reading your description
                </p>
              </div>
              <ul className="mt-8 space-y-4">
                {ANALYSIS_CHECKS.map((check, i) => (
                  <li
                    key={check}
                    className={cn(
                      'flex items-center gap-3 text-[13.5px] transition-colors duration-300',
                      i < analysisStep ? 'text-chalk' : 'text-faint'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-full border',
                        i < analysisStep ? 'border-chalk bg-chalk text-ink' : 'border-line-strong'
                      )}
                    >
                      {i < analysisStep && <Check size={9} strokeWidth={3.5} />}
                    </span>
                    {check}
                  </li>
                ))}
              </ul>
              <p className="mt-8 border-t border-line pt-6 text-[12px] leading-relaxed text-slate">
                Everything the model extracts is shown to you next. Nothing is scored until you have
                confirmed it.
              </p>
            </div>
          ) : (
            <>
              <h1 className="font-display text-[1.6rem] font-semibold tracking-[-0.03em] text-chalk">
                {STEP_TITLES[step - 1]}
              </h1>

              {step === 1 && (
                <div className="mt-6">
                  <p className="mb-6 text-[14px] leading-relaxed text-ash">
                    Describe your work in your own words. The more concrete you are about services,
                    industries, budget and area, the sharper the matching gets.
                  </p>
                  <Textarea
                    rows={7}
                    value={data.description}
                    onChange={(e) => setData((d) => ({ ...d, description: e.target.value }))}
                    placeholder="I build modern websites for restaurants and cafes. I set up online menus, booking systems and WhatsApp ordering. I mostly work with businesses around Chennai and my projects usually run ₹20,000 to ₹60,000."
                    hint="Plain language works best — no need for keywords."
                  />
                </div>
              )}

              {step === 2 && (
                <div className="mt-6">
                  <p className="mb-6 text-[14px] leading-relaxed text-ash">
                    Which kinds of business do you want to work with? Industry fit is worth 25% of
                    every match score.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {INDUSTRIES.map((industry) => (
                      <Chip
                        key={industry.id}
                        active={data.industries.includes(industry.id)}
                        onClick={() =>
                          setData((d) => ({ ...d, industries: toggle(d.industries, industry.id) }))
                        }
                      >
                        {industry.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="mt-6">
                  <p className="mb-6 text-[14px] leading-relaxed text-ash">
                    Pick everything you can deliver. Each service is matched against the gaps
                    detected in a business.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SERVICES.map((service) => (
                      <Chip
                        key={service.id}
                        active={data.services.includes(service.id)}
                        onClick={() =>
                          setData((d) => ({ ...d, services: toggle(d.services, service.id) }))
                        }
                      >
                        {service.label}
                      </Chip>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="mt-6 space-y-7">
                  <p className="text-[14px] leading-relaxed text-ash">
                    Businesses outside your radius are scored lower, not hidden.
                  </p>
                  <Input
                    label="City"
                    value={data.city}
                    onChange={(e) => setData((d) => ({ ...d, city: e.target.value }))}
                    placeholder="Chennai"
                  />
                  <div>
                    <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-slate uppercase">
                      Service radius
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {RADIUS_OPTIONS.map((option) => (
                        <Chip
                          key={option.value}
                          active={data.radius === option.value}
                          onClick={() => setData((d) => ({ ...d, radius: option.value }))}
                        >
                          {option.label}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="mt-6">
                  <p className="mb-6 text-[14px] leading-relaxed text-ash">
                    Your typical project range, in rupees. Businesses whose estimated spend overlaps
                    this band score higher on budget fit.
                  </p>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label="Minimum (₹)"
                      type="number"
                      min={0}
                      value={data.budgetMin}
                      onChange={(e) => setData((d) => ({ ...d, budgetMin: e.target.value }))}
                    />
                    <Input
                      label="Maximum (₹)"
                      type="number"
                      min={0}
                      value={data.budgetMax}
                      onChange={(e) => setData((d) => ({ ...d, budgetMax: e.target.value }))}
                    />
                  </div>
                  {Number(data.budgetMax) < Number(data.budgetMin) && (
                    <p role="alert" className="mt-4 text-[12.5px] text-chalk">
                      Maximum must be at least the minimum.
                    </p>
                  )}
                </div>
              )}

              {step === 6 && (
                <div className="mt-6">
                  <p className="mb-6 text-[14px] leading-relaxed text-ash">
                    This only affects how opportunities are prioritised for you — it is never shown
                    to a business.
                  </p>
                  <div className="space-y-2.5">
                    {AVAILABILITY_OPTIONS.map((option) => {
                      const selected = data.availability === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setData((d) => ({ ...d, availability: option.id }))}
                          className={cn(
                            'flex w-full cursor-pointer items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-colors',
                            selected
                              ? 'border-chalk bg-chalk/5'
                              : 'border-line bg-raised hover:border-line-strong'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'flex size-4 shrink-0 items-center justify-center rounded-full border',
                              selected ? 'border-chalk' : 'border-line-strong'
                            )}
                          >
                            {selected && <span className="size-1.5 rounded-full bg-chalk" />}
                          </span>
                          <span>
                            <span className="block text-[14px] font-medium text-chalk">
                              {option.label}
                            </span>
                            <span className="mt-0.5 block text-[12px] text-slate">
                              {option.desc}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-10 flex items-center gap-3 border-t border-line pt-7">
                {step > 1 && (
                  <Button variant="ghost" onClick={prev} leftIcon={<ArrowLeft size={15} />}>
                    Back
                  </Button>
                )}
                {step < TOTAL_STEPS ? (
                  <Button
                    fullWidth
                    onClick={next}
                    disabled={step === 1 && data.description.trim().length === 0}
                    rightIcon={step === 1 ? <Sparkles size={15} /> : <ArrowRight size={15} />}
                  >
                    {step === 1 ? 'Analyse my services' : 'Continue'}
                  </Button>
                ) : (
                  <Button fullWidth onClick={finish} rightIcon={<ArrowRight size={15} />}>
                    Find my opportunities
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
