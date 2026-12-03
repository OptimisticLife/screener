import React from 'react';
import { cn } from '../../lib/utils.js';

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-[20px] border border-[rgba(24,17,16,0.07)] bg-surface text-ink shadow-[0_2px_12px_rgba(24,17,16,0.03)]',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn('flex items-start justify-between gap-4 px-6 pt-6 pb-4', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }) {
  return (
    <h2
      className={cn(
        'text-[20px] sm:text-[22px] font-light leading-[1.25] tracking-[-0.015em] text-ink',
        className
      )}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }) {
  return <div className={cn('px-6 pb-6', className)} {...props} />;
}
