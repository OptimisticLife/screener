import React from 'react';
import { fmt } from '../../../utils/formatters.js';

export function MarketPulse({ globalContext = {} }) {
  const items = globalContext?.items || [];
  if (items.length === 0) return null;

  return (
    <section aria-label="Market Pulse" className="space-y-3">
      <h2 className="text-[15px] font-normal text-ink">Market Pulse</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {items.map((m) => (
          <div key={m.id} className="rounded-xl border border-[#ECEAE5] bg-surface px-3 py-2.5">
            <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585] truncate">
              {m.label}
            </div>
            <div className="ds-num mt-1 text-[14px] font-normal text-ink">
              {m.available ? m.price.toLocaleString('en-IN') : '—'}
            </div>
            {m.available && (
              <div className={`ds-num text-[11px] ${m.changePct >= 0 ? 'text-bull' : 'text-bear'}`}>
                {m.changePct >= 0 ? '+' : ''}{fmt(m.changePct, 2)}%
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
