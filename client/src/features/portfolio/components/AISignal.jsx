import React from 'react';
import { Badge } from '../../../components/ui/badge.jsx';
import { mapShortDecision } from './ActionCard.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function AISignal({ holding }) {
  const { tag, tone } = mapShortDecision(holding.signal);
  const snap = holding.technicalSnapshot || {};
  const ev = holding.evidence || {};
  const triggerPrice =
    tag === 'BUY' || tag === 'WAIT'
      ? snap.sma20 || holding.idealAddPrice || holding.currentPrice
      : holding.targetPrice;

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h3 className="text-[15px] font-normal text-ink">AI Decision</h3>
          <Badge tone={tone}>{tag}</Badge>
        </div>
        <span className="ds-num text-[13px] text-ink">
          Conviction {holding.conviction.toFixed(1)}/10
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-[12.5px]">
        <div className="rounded-xl bg-[#F7F5F0] p-3">
          <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">Trend Status</div>
          <div className="mt-1 text-ink">{snap.technicalState || 'Sideways'}</div>
        </div>
        <div className="rounded-xl bg-[#F7F5F0] p-3">
          <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">Fundamentals</div>
          <div className="mt-1 text-ink">{holding.fundamentals?.health || 'Average'}</div>
        </div>
        <div className="rounded-xl bg-[#F7F5F0] p-3">
          <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">Key Trigger</div>
          <div className="ds-num mt-1 text-ink">₹{fmtPrice(triggerPrice)}</div>
        </div>
        <div className="rounded-xl bg-[#F7F5F0] p-3">
          <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">Preferred Zone</div>
          <div className="ds-num mt-1 text-ink truncate">{ev.preferredBuyingZone || '—'}</div>
        </div>
      </div>

      <div className="text-[13px] text-ink-secondary">{ev.whySuggested}</div>
    </div>
  );
}
