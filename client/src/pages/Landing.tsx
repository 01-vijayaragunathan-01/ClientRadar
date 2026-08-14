// ─── Landing Page ─────────────────────────────────────────────────────────────

import { useLayoutEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Reveal } from '@/components/motion/Reveal';
import { CountUp } from '@/components/motion/CountUp';
import { HeroCarousel } from '@/components/landing/HeroCarousel';
import { HorizontalShowcase } from '@/components/landing/HorizontalShowcase';
import { PipelineSection } from '@/components/landing/PipelineSection';
import { TradeWorkflows } from '@/components/landing/TradeWorkflows';
import { RhombusField } from '@/components/landing/RhombusField';
import { SignalRow } from '@/components/landing/SignalDot';
import { AppPreview } from '@/components/landing/AppPreview';
import { ROUTES } from '@/constants/routes';
import {
  EXAMPLE_SIGNALS,
  METRICS,
  PROFESSIONALS,
  STEPS,
} from '@/constants/landing';
import { refreshScrollTriggers } from '@/lib/motion';

// ─── Section scaffolding ──────────────────────────────────────────────────────

function Section({
  id,
  children,
  className,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`border-b border-line ${className ?? ''}`}>
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        {children}
      </div>
    </section>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[10px] tracking-[0.22em] text-slate uppercase">{children}</p>;
}

function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2
      className={`font-display text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.035em] text-chalk sm:text-[2.8rem] ${className ?? ''}`}
    >
      {children}
    </h2>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function Landing() {
  const navigate = useNavigate();

  // Hero and panel imagery loads late; ScrollTrigger needs to re-measure once
  // it lands, or every pinned start/end position is computed against the wrong
  // document height.
  useLayoutEffect(() => {
    window.addEventListener('load', refreshScrollTriggers);
    return () => window.removeEventListener('load', refreshScrollTriggers);
  }, []);

  return (
    // `overflow-x-clip`, not `overflow-x-hidden`: `hidden` forces the computed
    // `overflow-y` to `auto`, which turns this element into a scroll container
    // and breaks both GSAP pinning and the sticky column further down. `clip`
    // contains the same overflow without creating one.
    <div className="min-h-screen overflow-x-clip bg-ink">
      <Navbar />

      <HeroCarousel />

            {/* The business marquee lives in components/landing/Marquee.tsx —
          mount <BusinessMarquee /> here to re-enable it. */}

      {/* ── Metrics ──────────────────────────────────────────────────────── */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <Reveal
            as="ul"
            stagger={0.1}
            className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x"
          >
            {METRICS.map((metric) => (
              <li key={metric.label} className="px-2 py-10 lg:px-8">
                <p className="font-display text-[2.6rem] leading-none font-semibold tracking-[-0.04em] text-chalk tabular-nums">
                  <CountUp value={metric.value} suffix={metric.suffix} />
                </p>
                <p className="mt-3 max-w-[13rem] text-[12.5px] leading-relaxed text-slate">
                  {metric.label}
                </p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      {/* ── What it actually does ────────────────────────────────────────── */}
      <PipelineSection />

      {/* ── One engine, many trades ──────────────────────────────────────── */}
      <TradeWorkflows />

      {/* ── Sectors (pinned horizontal scroll) ───────────────────────────── */}
      <HorizontalShowcase />

      {/* ── Product ──────────────────────────────────────────────────────── */}
      <Section>
        <Reveal className="max-w-2xl">
          <Eyebrow>The feed</Eyebrow>
          <SectionTitle className="mt-5">One list, ordered by evidence.</SectionTitle>
          <p className="mt-6 text-[15px] leading-relaxed text-ash">
            No inbox to work through and no bidding. Businesses arrive ranked, each carrying the
            score that put it there and the gaps that produced the score.
          </p>
        </Reveal>

        <Reveal y={40} className="mt-16">
          <AppPreview />
        </Reveal>
      </Section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <Section id="how-it-works" className="bg-panel">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-20">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <Reveal>
                <Eyebrow>How it works</Eyebrow>
                <SectionTitle className="mt-5">
                  From a paragraph
                  <br />
                  to a ranked list.
                </SectionTitle>
                <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-ash">
                  Four stages sit between what you write and what you see. Only the first uses a
                  language model.
                </p>
              </Reveal>
            </div>
          </div>

          <Reveal as="ul" stagger={0.12} className="lg:col-span-8">
            {STEPS.map((step) => (
              <li key={step.index} className="border-t border-line py-9 first:border-t-0 first:pt-0">
                <div className="flex gap-6 sm:gap-10">
                  <span className="font-mono text-[12px] text-faint tabular-nums">{step.index}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[1.35rem] font-semibold tracking-[-0.025em] text-chalk">
                      {step.title}
                    </h3>
                    <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-ash">
                      {step.body}
                    </p>
                    <p className="mt-4 font-mono text-[11.5px] leading-relaxed text-slate">
                      {step.detail}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </Reveal>
        </div>
      </Section>

      {/* ── Signals ──────────────────────────────────────────────────────── */}
      <Section id="signals">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <Eyebrow>Digital presence analysis</Eyebrow>
            <SectionTitle className="mt-5">
              We report what the
              <br />
              data shows. Nothing more.
            </SectionTitle>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ash">
              Each business is checked against publicly available signals. Where a signal is absent,
              ClientRadar says <span className="text-chalk">not detected</span> — never “does not
              exist”. Absence from the data is not proof of absence in the world, and a tool that
              blurs the two will eventually embarrass you in front of a prospect.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-7">
              {(
                [
                  { key: 'detected', label: 'Detected', dot: 'border-chalk bg-chalk' },
                  { key: 'missing', label: 'Not detected', dot: 'border-ash' },
                  { key: 'unknown', label: 'Unknown', dot: 'border-dashed border-faint' },
                ] as const
              ).map((legend) => (
                <span key={legend.key} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className={`size-2 rounded-full border ${legend.dot}`} />
                  <span className="font-mono text-[10px] tracking-[0.12em] text-slate uppercase">
                    {legend.label}
                  </span>
                </span>
              ))}
            </div>
          </Reveal>

          <Reveal y={36}>
            <div className="overflow-hidden rounded-3xl border border-line bg-panel">
              <div className="relative h-44">
                <img
                  src="https://images.unsplash.com/photo-1552566626-52f8b828add9?w=1200&h=600&fit=crop"
                  alt=""
                  loading="lazy"
                  className="size-full object-cover opacity-60 grayscale"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/50 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                  <div>
                    <p className="font-display text-[16px] font-semibold text-chalk">
                      Anjappar Chettinad
                    </p>
                    <p className="mt-0.5 text-[12px] text-ash">Restaurant · Egmore, Chennai</p>
                  </div>
                  <p className="font-mono text-[10px] tracking-[0.14em] text-faint uppercase">
                    8 signals
                  </p>
                </div>
              </div>

              <div className="px-7 pt-2 pb-7">
                {EXAMPLE_SIGNALS.map((signal) => (
                  <SignalRow key={signal.label} label={signal.label} status={signal.status} />
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </Section>



      {/* ── Professionals ────────────────────────────────────────────────── */}
      <Section id="professionals" className="relative overflow-hidden bg-panel">
        <RhombusField />
        <Reveal className="max-w-2xl">
          <Eyebrow>Who it’s for</Eyebrow>
          <SectionTitle className="mt-5">Anyone who sells a service to a business.</SectionTitle>
          <p className="mt-6 text-[15px] leading-relaxed text-ash">
            The matching engine has no opinion about your trade. It compares what you offer against
            what a business appears to be missing — so the same mechanism works whether you write
            code, take photographs, or run campaigns.
          </p>
        </Reveal>

        <Reveal
          as="ul"
          stagger={0.06}
          className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-4"
        >
          {PROFESSIONALS.map((role, i) => (
            <li
              key={role}
              className="flex items-baseline gap-4 bg-ink px-6 py-9 transition-colors hover:bg-panel"
            >
              <span className="font-mono text-[10px] text-faint tabular-nums">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-[14px] font-medium text-chalk">{role}</span>
            </li>
          ))}
        </Reveal>
      </Section>

      {/* ── Final CTA ────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        <img
          src="https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1800&h=1000&fit=crop"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover opacity-[0.08] grayscale"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-ink/80 to-ink" />

        <div className="relative mx-auto max-w-7xl px-5 py-28 text-center sm:px-8 sm:py-36 lg:px-12">
          <Reveal>
            <SectionTitle className="mx-auto max-w-3xl !text-[2.4rem] sm:!text-[3.4rem]">
              Stop guessing which
              <br />
              businesses need you.
            </SectionTitle>
            <p className="mx-auto mt-7 max-w-lg text-[15.5px] leading-relaxed text-ash">
              Describe your services once. ClientRadar keeps the ranked list current, and tells you
              why each business is on it.
            </p>
            <div className="mt-11 flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate(ROUTES.REGISTER)}
                rightIcon={<ArrowRight size={17} />}
              >
                Create your account
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate(ROUTES.LOGIN)}>
                Sign in
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}
