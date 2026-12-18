import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
}

export function Card({ glow = false, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-800 bg-[#111622] p-5',
        glow && 'transition-colors hover:border-sky-500/40',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
