// ─── Auth Layout ──────────────────────────────────────────────────────────────
// Split screen: an editorial panel on the left, the form on the right. The
// panel collapses away below `lg` so small screens get the form immediately.

import React from 'react';
import { Logo } from '@/components/layout/Logo';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

const SIGNALS = [
  'Website not detected',
  'Online ordering not detected',
  'Booking system not detected',
  '1,127 reviews · high footfall',
];

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Editorial panel */}
      <div className="relative hidden overflow-hidden border-r border-line bg-panel lg:flex lg:flex-col lg:justify-between lg:p-14">
        <img
          src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&h=1600&fit=crop"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover opacity-[0.14] grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/40 to-ink" />

        <div className="relative">
          <Logo />
        </div>

        <div className="relative max-w-md">
          <p className="mb-6 font-mono text-[10px] tracking-[0.2em] text-slate uppercase">
            What a match looks like
          </p>

          <div className="rounded-2xl border border-line bg-ink/70 p-6 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-display text-[15px] font-semibold text-chalk">
                  Anjappar Chettinad
                </p>
                <p className="mt-0.5 text-[12px] text-slate">Restaurant · Egmore, Chennai</p>
              </div>
              <div className="rounded-xl bg-chalk px-3 py-2 font-mono text-[15px] font-semibold text-ink tabular-nums">
                91
              </div>
            </div>

            <ul className="mt-5 space-y-2.5 border-t border-line pt-5">
              {SIGNALS.map((signal) => (
                <li key={signal} className="flex items-start gap-2.5 text-[12.5px] text-ash">
                  <span aria-hidden="true" className="mt-1.5 size-1 shrink-0 rounded-full bg-ash" />
                  {signal}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-8 text-[13px] leading-relaxed text-slate">
            Every opportunity in ClientRadar carries the evidence that produced its score — so you
            know what to say before you make contact.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-ink px-5 py-14 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo size="sm" />
          </div>

          <h1 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.03em] text-chalk">
            {title}
          </h1>
          {subtitle && <p className="mt-3 text-[14px] leading-relaxed text-ash">{subtitle}</p>}

          <div className="mt-9">{children}</div>
        </div>
      </div>
    </div>
  );
}
