// ─── Input ────────────────────────────────────────────────────────────────────

import React from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  id,
  className,
  ...props
}: InputProps) {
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
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={cn(
            'h-12 w-full rounded-xl border bg-raised text-sm text-chalk',
            'placeholder:text-faint',
            'transition-colors duration-150 focus:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-40',
            error
              ? 'border-chalk/60 focus:border-chalk'
              : 'border-line hover:border-line-strong focus:border-ash',
            leftIcon ? 'pl-11' : 'pl-4',
            rightIcon ? 'pr-11' : 'pr-4',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <span className="absolute top-1/2 right-4 -translate-y-1/2 text-slate">{rightIcon}</span>
        )}
      </div>
      {error && (
        <p className="flex items-center gap-1.5 text-[12px] text-chalk" role="alert">
          <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-chalk" />
          {error}
        </p>
      )}
      {hint && !error && <p className="text-[12px] text-slate">{hint}</p>}
    </div>
  );
}
