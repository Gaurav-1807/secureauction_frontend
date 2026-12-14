import { cn } from '@/lib/cn';
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'dark' | 'outline' | 'outline-light' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground border border-primary hover:bg-primary-dark',
  dark: 'bg-ink text-white border border-ink hover:opacity-90',
  outline: 'bg-transparent text-ink border border-ink hover:bg-surface-alt',
  'outline-light': 'bg-transparent text-white border border-white/70 hover:bg-white/10',
  ghost: 'bg-transparent text-primary border border-transparent hover:bg-primary-lighter',
  danger: 'bg-danger-lighter text-danger border border-danger-lighter hover:bg-danger hover:text-white',
};

export function Button({
  variant = 'primary',
  className,
  ...props
}: { variant?: Variant } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        'inline-flex h-12 items-center justify-center gap-2 px-5 text-sm font-semibold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-dark',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
