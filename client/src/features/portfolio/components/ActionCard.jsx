import React from 'react';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function mapShortDecision(signal = '') {
  const s = String(signal).toUpperCase();
  if (s.includes('STRONG ACCUMULATION') || s.includes('ACCUMULATE')) return { tag: 'BUY', tone: 'bull' };
  if (s.includes('REVIEW EXIT')) return { tag: 'REDUCE', tone: 'accent' };
  if (s.includes('AVOID') || s.includes('WAIT')) return { tag: 'WAIT', tone: 'bear' };
  return { tag: 'HOLD', tone: 'neutral' };
}

export function ActionCard({ holding, onSelect }) {
  const { tag, tone } = mapShortDecision(holding.signal);
  const isPos = holding.pnlPct >= 0;
  const triggerPrice =
    tag === 'BUY' || tag === 'WAIT'
      ? holding.technicalSnapshot?.sma20 || holding.idealAddPrice || holding.currentPrice
      : holding.targetPrice;

  const shortAction =
    tag === 'BUY'
      ? `Add near ${holding.idealAddZone}`
      : tag === 'WAIT'
      ? 'Wait for trend confirmation'
      : tag === 'REDUCE'
      ? 'Trim into spike; avoid chasing'
      : `Hold toward ₹${fmtPrice(holding.targetPrice)}`;

  return (
    <button
      type="button"
      onClick={() => onSelect(holding.symbol)}
      className="w-full rounded-2xl border border-[#ECEAE5] bg-surface p-4 text-left transition-colors hover:border-accent/40 cursor-pointer flex flex-col justify-between gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[15px] font-normal text-ink">{holding.symbol}</div>
          <div className="ds-num mt-0.5 text-[18px] font-normal text-ink">
            ₹{fmtPrice(holding.currentPrice)}
          </div>
        </div>
        <div className="text-right">
          <Badge tone={tone}>{tag}</Badge>
          <div className={`ds-num mt-1 text-[12.5px] ${isPos ? 'text-bull' : 'text-bear'}`}>
            {isPos ? '+' : ''}{fmt(holding.pnlPct, 2)}%
          </div>
        </div>
      </div>

      <div className="ds-num flex items-center justify-between border-t border-[#ECEAE5] pt-2.5 text-[12px] text-[#858585]">
        <span>Conviction <strong className="font-normal text-ink">{holding.conviction.toFixed(1)}/10</strong></span>
        <span>Trigger <strong className="font-normal text-ink">₹{fmtPrice(triggerPrice)}</strong></span>
      </div>

      <div className="text-[12px] text-ink-secondary truncate">{shortAction}</div>
    </button>
  );
}
