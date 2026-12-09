import React from 'react';
import { StockDetailHeader } from './StockDetailHeader.jsx';
import { AveragingSimulator } from './AveragingSimulator.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { mapShortDecision } from './ActionCard.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const na = (v, s = '') => (v != null && v !== '' ? `${v}${s}` : 'Unavailable');

export function HoldingDetailWorkspace({
  holding,
  cashBalance,
  canOpenFullPage,
  onBack,
  onOpenFullPage,
  onDelete,
  onSavePlan
}) {
  if (!holding) return null;

  const { tag, tone } = mapShortDecision(holding.signal);
  const snap = holding.technicalSnapshot || {};
  const fund = holding.fundamentals || {};
  const fm = fund.metrics || {};
  const ev = holding.evidence || {};
  const isPos = holding.pnlRs >= 0;

  return (
    <div className="space-y-5">
      <StockDetailHeader
        holding={holding}
        canOpenFullPage={canOpenFullPage}
        onBack={onBack}
        onOpenFullPage={onOpenFullPage}
        onDelete={onDelete}
      />

      {/* Unified Position & AI Decision Card */}
      <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5 border-b border-[#ECEAE5] pb-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Position</div>
            <div className="ds-num mt-1 text-[16px] text-ink">{holding.qty} shares</div>
            <div className="ds-num text-[12px] text-[#858585]">Avg ₹{fmtPrice(holding.avgBuyPrice)}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Invested → Current</div>
            <div className="ds-num mt-1 text-[16px] text-ink">₹{fmtPrice(holding.currentValue)}</div>
            <div className="ds-num text-[12px] text-[#858585]">Cost ₹{fmtPrice(holding.investedValue)}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Unrealized P&amp;L</div>
            <div className={`ds-num mt-1 text-[16px] ${isPos ? 'text-bull' : 'text-bear'}`}>
              {isPos ? '+' : '-'}₹{fmtPrice(Math.abs(holding.pnlRs))}
            </div>
            <div className={`ds-num text-[12px] ${isPos ? 'text-bull' : 'text-bear'}`}>
              {isPos ? '+' : ''}{fmt(holding.pnlPct, 2)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">AI Decision</div>
            <div className="mt-1 flex items-center gap-2">
              <Badge tone={tone}>{tag}</Badge>
              <span className="ds-num text-[14px] text-ink">{holding.conviction.toFixed(1)}/10</span>
            </div>
            <div className="text-[12px] text-[#858585] mt-0.5">{snap.technicalState || 'Sideways'}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Preferred Buy Zone</div>
            <div className="ds-num mt-1 text-[14px] text-ink">{ev.preferredBuyingZone || '—'}</div>
            <div className="ds-num text-[12px] text-[#858585]">Target ₹{fmtPrice(holding.targetPrice)} ({holding.estimatedDaysRange})</div>
          </div>
        </div>

        <p className="text-[13px] text-ink-secondary">{ev.whySuggested}</p>

        {/* Clean Two-Column Technical & Fundamental Rows (No small jumping cards) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 border-t border-[#ECEAE5] pt-4">
          <div className="space-y-2 text-[12.5px]">
            <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Technicals</div>
            <div className="flex justify-between py-1 border-b border-[#ECEAE5]/60">
              <span className="text-[#858585]">RSI (14) · MACD Hist</span>
              <span className="ds-num text-ink">{na(snap.rsi14)} · {na(snap.macdHist)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#ECEAE5]/60">
              <span className="text-[#858585]">EMA 20 / 50 / 200</span>
              <span className="ds-num text-ink">{na(snap.ema20)} / {na(snap.ema50)} / {na(snap.ema200)}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#858585]">20D Support / Resistance</span>
              <span className="ds-num text-ink">₹{snap.support20 ? fmtPrice(snap.support20) : '—'} / ₹{snap.resistance20 ? fmtPrice(snap.resistance20) : '—'}</span>
            </div>
          </div>

          <div className="space-y-2 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Fundamentals</span>
              <Badge tone={fund.health === 'Strong' ? 'bull' : fund.health === 'Weak' ? 'bear' : 'accent'}>
                {fund.health || 'Average'}
              </Badge>
            </div>
            <div className="flex justify-between py-1 border-b border-[#ECEAE5]/60">
              <span className="text-[#858585]">P/E · P/B · Debt/Equity</span>
              <span className="ds-num text-ink">{na(fm.pe)} · {na(fm.pb)} · {na(fm.debtToEquity)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#ECEAE5]/60">
              <span className="text-[#858585]">ROE · Operating Margin</span>
              <span className="ds-num text-ink">{na(fm.roe, '%')} · {na(fm.operatingMargin, '%')}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#858585]">Revenue · Profit Growth</span>
              <span className="ds-num text-ink">{na(fm.revenueGrowth, '%')} · {na(fm.profitGrowth, '%')}</span>
            </div>
          </div>
        </div>
      </div>

      <AveragingSimulator
        holding={holding}
        cashBalance={cashBalance}
        onSavePlan={onSavePlan}
      />

      {holding.newsEvidence?.length > 0 && (
        <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-2.5">
          <div className="text-[11px] uppercase tracking-[0.05em] text-[#858585]">Recent News Evidence</div>
          <div className="divide-y divide-[#ECEAE5]">
            {holding.newsEvidence.slice(0, 4).map((n, i) => (
              <a
                key={i}
                href={n.link}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-3 py-2 text-[12.5px] text-ink hover:text-accent"
              >
                <span className="truncate">{n.title}</span>
                <span className="shrink-0 text-[11px] text-[#858585]">{n.source} · {n.timeAgo}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
