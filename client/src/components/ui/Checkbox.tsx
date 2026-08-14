// ─── Checkbox ─────────────────────────────────────────────────────────────────

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  description?: string;
}

export function Checkbox({ label, description, id, className, ...props }: CheckboxProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <label
      htmlFor={inputId}
      className={cn(
        'group flex cursor-pointer items-start gap-3',
        props.disabled && 'cursor-not-allowed opacity-40',
        className
      )}
    >
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" id={inputId} className="peer sr-only" {...props} />
        <span
          className={cn(
            'flex size-4 items-center justify-center rounded border border-line-strong bg-raised',
            'transition-colors duration-150 group-hover:border-ash',
            'peer-checked:border-chalk peer-checked:bg-chalk',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-chalk/60 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-ink'
          )}
        >
          <Check
            size={11}
            strokeWidth={3}
            className="text-ink opacity-0 transition-opacity peer-checked:opacity-100"
          />
        </span>
      </span>
      {(label || description) && (
        <span>
          {label && <span className="block text-[13px] font-medium text-chalk">{label}</span>}
          {description && <span className="mt-0.5 block text-[12px] text-slate">{description}</span>}
        </span>
      )}
    </label>
  );
}
