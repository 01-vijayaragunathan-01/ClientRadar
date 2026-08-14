// ─── Textarea ─────────────────────────────────────────────────────────────────

import React from 'react';
import { cn } from '@/lib/utils';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, id, className, ...props }: TextareaProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label
          htmlFor={inputId}
          className="font-mono text-[10px] font-medium tracking-[0.14em] text-slate uppercase"
        >
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'w-full resize-none rounded-xl border bg-raised px-4 py-3.5 text-sm leading-relaxed text-chalk',
          'placeholder:text-faint',
          'transition-colors duration-150 focus:outline-none',
          'disabled:cursor-not-allowed disabled:opacity-40',
          error
            ? 'border-chalk/60 focus:border-chalk'
            : 'border-line hover:border-line-strong focus:border-ash',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-[12px] text-chalk" role="alert">
          {error}
        </p>
      )}
      {hint && !error && <p className="text-[12px] text-slate">{hint}</p>}
    </div>
  );
}
