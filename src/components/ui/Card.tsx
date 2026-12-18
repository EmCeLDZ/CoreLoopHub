import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
}

export function Card({ glow = false, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'nextgen-card rounded-xl border border-slate-800/90 p-5 backdrop-blur-sm',
        glow && 'nextgen-card-glow',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
