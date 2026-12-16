import React from 'react';
import { ArrowLeft, ArrowUpRight, Trash2 } from 'lucide-react';
import { Badge } from '../../../components/ui/badge.jsx';
import { mapShortDecision } from './ActionCard.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function StockDetailHeader({ holding, canOpenFullPage, onBack, onOpenFullPage, onDelete }) {
  const { tag, tone } = mapShortDecision(holding.signal);
  const isDayPos = (holding.dayChangePct || 0) >= 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECEAE5] bg-surface p-5">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to portfolio"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ECEAE5] text-ink-secondary hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] font-normal text-ink">{holding.symbol}</h2>
            <span className="rounded-full bg-[#F7F5F0] px-2 py-0.5 text-[11px] text-[#858585]">NSE</span>
            <Badge tone={tone}>{tag}</Badge>
            <span className="ds-num text-[12px] text-[#858585]">
              Conviction <strong className="font-normal text-ink">{holding.conviction.toFixed(1)}/10</strong>
            </span>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[#858585] truncate">
            {holding.name} · {holding.paceLabel}
          </p>
        </div>
      </div>

      <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-4 border-t border-[#ECEAE5] pt-3 sm:border-0 sm:pt-0 sm:ml-auto">
        <div className="sm:text-right">
          <div className="ds-num text-[20px] font-normal text-ink">₹{fmtPrice(holding.currentPrice)}</div>
          <div className={`ds-num text-[12px] ${isDayPos ? 'text-bull' : 'text-bear'}`}>
            {isDayPos ? '+' : ''}{fmt(holding.dayChangePct, 2)}% today
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {canOpenFullPage && (
            <button
              type="button"
              onClick={onOpenFullPage}
              title="Open full Stock Research Page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECEAE5] text-[#858585] hover:text-ink cursor-pointer"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(holding.symbol)}
            title="Remove holding"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ECEAE5] text-[#858585] hover:text-bear cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
