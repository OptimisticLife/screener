import React from 'react';
import { fmtPrice } from '../../../utils/formatters.js';

export function PortfolioAllocation({ risk = {} }) {
  const equityPct = risk.equityPct ?? 0;
  const cashPct = risk.cashPct ?? 100;
  const stockExposure = risk.stockExposure || [];
  const sectorExposure = risk.sectorExposure || [];

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-normal text-ink">Portfolio Allocation</h2>
        <span className="ds-num text-[12px] text-[#858585]">
          Equity {equityPct}% · Cash {cashPct}%
        </span>
      </div>

      {/* Equity vs Cash Bar */}
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F7F5F0]">
        <div className="bg-accent" style={{ width: `${equityPct}%` }} />
        <div className="bg-bull/70" style={{ width: `${cashPct}%` }} />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="space-y-2.5">
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#858585]">
            Stock Concentration
          </div>
          {stockExposure.slice(0, 5).map((s) => (
            <div key={s.symbol} className="space-y-1">
              <div className="ds-num flex justify-between text-[12px]">
                <span className="text-ink">{s.symbol}</span>
                <span className="text-[#858585]">{s.weightPct}% · ₹{fmtPrice(s.value)}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F7F5F0] overflow-hidden">
                <div className="h-full bg-accent/85" style={{ width: `${Math.min(100, s.weightPct)}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#858585]">
            Sector Concentration
          </div>
          {sectorExposure.slice(0, 5).map((sec) => (
            <div key={sec.sector} className="space-y-1">
              <div className="ds-num flex justify-between text-[12px]">
                <span className="text-ink truncate max-w-[180px]">{sec.sector}</span>
                <span className="text-[#858585]">{sec.weightPct}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F7F5F0] overflow-hidden">
                <div className="h-full bg-bull/75" style={{ width: `${Math.min(100, sec.weightPct)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
