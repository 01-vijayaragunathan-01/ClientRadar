// ─── Avatar ───────────────────────────────────────────────────────────────────

import { cn, getInitials } from '@/lib/utils';

interface AvatarProps {
  name?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeStyles = {
  xs: 'size-6 text-[9px]',
  sm: 'size-8 text-[10px]',
  md: 'size-10 text-[12px]',
  lg: 'size-12 text-[14px]',
  xl: 'size-16 text-[18px]',
};

export function Avatar({ name = '', src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn(
          'shrink-0 rounded-full border border-line object-cover grayscale',
          sizeStyles[size],
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full border border-line-strong bg-elevated font-mono font-semibold tracking-wide text-chalk',
        sizeStyles[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
