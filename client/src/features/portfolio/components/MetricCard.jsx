import React from 'react';

export function MetricCard({
  label,
  value,
  subValue = null,
  tone = 'default', // 'default' | 'bull' | 'bear' | 'accent'
  action = null
}) {
  const toneCls =
    tone === 'bull'
      ? 'text-bull'
      : tone === 'bear'
      ? 'text-bear'
      : tone === 'accent'
      ? 'text-accent'
      : 'text-ink';

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-normal uppercase tracking-[0.06em] text-[#858585]">
          {label}
        </span>
        {action}
      </div>
      <div className={`ds-num mt-2 text-[22px] sm:text-[24px] font-normal tracking-tight leading-none ${toneCls}`}>
        {value}
      </div>
      {subValue != null && (
        <div className={`ds-num mt-1.5 text-[12px] font-normal ${tone === 'default' ? 'text-[#858585]' : toneCls}`}>
          {subValue}
        </div>
      )}
    </div>
  );
}
