import React from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'default'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'red'
  | 'purple'
  | 'slate';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'border-slate-700 bg-slate-800/80 text-slate-200',
  sky: 'border-[rgb(var(--cl-accent-rgb)/0.38)] bg-[rgb(var(--cl-accent-rgb)/0.12)] text-[var(--cl-accent)]',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  red: 'border-red-500/40 bg-red-500/10 text-red-300',
  purple: 'border-purple-500/35 bg-purple-500/10 text-purple-300',
  slate: 'border-slate-800 bg-slate-900/90 text-slate-400',
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  mono?: boolean;
}

export function Badge({
  variant = 'default',
  mono = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight',
        mono && 'font-mono',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
