import React from 'react';
import { cn } from '../../lib/utils.js';

const TONE_CLASSES = {
  neutral: 'bg-subtle text-ink-secondary',
  accent: 'bg-[rgba(143,74,50,0.11)] text-accent',
  bull: 'bg-[rgba(46,125,91,0.12)] text-bull',
  bear: 'bg-[rgba(196,69,54,0.12)] text-bear',
  warn: 'bg-[rgba(180,105,30,0.12)] text-warn'
};

export function Badge({ tone = 'neutral', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-normal leading-5 whitespace-nowrap',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className
      )}
      {...props}
    />
  );
}
