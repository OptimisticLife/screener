import React from 'react';
import { cn } from '../../lib/utils.js';

const VARIANT_CLASSES = {
  primary: 'bg-accent text-white hover:bg-accent-hover shadow-[0_6px_18px_rgba(143,74,50,0.22)]',
  secondary: 'bg-surface text-ink border border-[rgba(24,17,16,0.12)] hover:bg-subtle shadow-[0_2px_8px_rgba(24,17,16,0.04)]',
  ghost: 'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink'
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-9 px-4 text-[13px]',
  icon: 'h-9 w-9 p-0'
};

export function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-normal transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-accent/25',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.secondary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    />
  );
}
