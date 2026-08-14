// ─── Select ───────────────────────────────────────────────────────────────────

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  error,
  hint,
  options,
  placeholder,
  id,
  className,
  ...props
}: SelectProps) {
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
        <select
          id={inputId}
          aria-invalid={error ? true : undefined}
          className={cn(
            'h-12 w-full cursor-pointer appearance-none rounded-xl border bg-raised pr-11 pl-4 text-sm',
            'transition-colors duration-150 focus:outline-none',
            'disabled:cursor-not-allowed disabled:opacity-40',
            error
              ? 'border-chalk/60 text-chalk'
              : 'border-line text-chalk hover:border-line-strong focus:border-ash',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" className="bg-raised text-slate">
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-raised text-chalk">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate"
        />
      </div>
      {error && (
        <p className="text-[12px] text-chalk" role="alert">
          {error}
        </p>
      )}
      {hint && !error && <p className="text-[12px] text-slate">{hint}</p>}
    </div>
  );
}
