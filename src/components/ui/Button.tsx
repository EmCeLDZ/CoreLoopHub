import React from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'emerald';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'btn-nextgen-primary text-slate-950 font-semibold hover:brightness-110 border border-white/20',
  secondary:
    'bg-slate-800/90 text-slate-100 hover:bg-slate-700 border border-slate-700/90 hover:border-slate-600',
  outline:
    'bg-transparent text-slate-200 border border-slate-700 hover:border-[var(--cl-accent)] hover:bg-[rgb(var(--cl-accent-rgb)/0.12)] hover:text-white',
  ghost:
    'bg-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent',
  danger:
    'bg-red-500/15 text-red-300 border border-red-500/40 hover:bg-red-500/25 hover:text-red-200',
  emerald:
    'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-3 text-sm sm:text-base rounded-xl gap-2',
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
