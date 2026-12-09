import React from 'react';
import { fmtPrice } from '../../../utils/formatters.js';

export function PortfolioHistory({ reportHistory = [], savedPlans = [] }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-3">
        <h2 className="text-[15px] font-normal text-ink">Daily Analysis History</h2>
        {reportHistory.length === 0 ? (
          <div className="py-6 text-[13px] text-[#858585]">
            Daily snapshots will appear here as your portfolio syncs each day.
          </div>
        ) : (
          <div className="divide-y divide-[#ECEAE5]">
            {reportHistory.map((r) => (
              <div key={r.date} className="ds-num flex items-center justify-between py-2.5 text-[12.5px]">
                <span className="text-ink">{r.date}</span>
                <span className="text-ink-secondary">
                  ₹{fmtPrice(r.totalCurrent)}{' '}
                  <span className={r.totalPnlPct >= 0 ? 'text-bull' : 'text-bear'}>
                    ({r.totalPnlPct >= 0 ? '+' : ''}{r.totalPnlPct}%)
                  </span>
                </span>
                <span className="text-[#858585]">Best: {r.bestSymbol || '—'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-3">
        <h2 className="text-[15px] font-normal text-ink">Saved Investment Plans</h2>
        {savedPlans.length === 0 ? (
          <div className="py-6 text-[13px] text-[#858585]">
            Save Conservative, Balanced, Aggressive, or Custom plans from any holding&apos;s simulator.
          </div>
        ) : (
          <div className="divide-y divide-[#ECEAE5]">
            {savedPlans.map((p) => (
              <div key={p.id} className="ds-num flex items-center justify-between py-2.5 text-[12.5px]">
                <div>
                  <span className="text-ink">{p.symbol}</span>
                  <span className="ml-2 text-[11.5px] text-[#858585]">({p.scenario})</span>
                </div>
                <span className="text-ink-secondary">
                  +{p.addQty} sh @ ₹{fmtPrice(p.entryPrice)} → Avg ₹{fmtPrice(p.newAvgPrice)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
