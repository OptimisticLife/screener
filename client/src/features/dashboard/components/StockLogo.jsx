import React from 'react';
import { cn } from '../../../lib/utils.js';

export function StockLogo({ symbol = '', className }) {
  const letters = String(symbol).slice(0, 2).toUpperCase();
  return (
    <div
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle/80 text-[11px] font-normal tracking-tight text-accent border border-[rgba(24,17,16,0.06)]',
        className
      )}
      aria-hidden="true"
    >
      {letters}
    </div>
  );
}
