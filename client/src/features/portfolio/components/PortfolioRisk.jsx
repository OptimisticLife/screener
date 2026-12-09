import React from 'react';
import { MetricCard } from './MetricCard.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function PortfolioRisk({ risk = {}, holdings = [] }) {
  const topStock = risk.stockExposure?.[0];
  const topSector = risk.sectorExposure?.[0];
  const weakest = holdings.slice().sort((a, b) => a.pnlPct - b.pnlPct)[0];

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-4">
      <h2 className="text-[15px] font-normal text-ink">Portfolio Risk</h2>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MetricCard
          label="Top Stock Exposure"
          value={topStock ? `${topStock.weightPct}%` : '—'}
          subValue={topStock?.symbol}
          tone={topStock?.weightPct > 28 ? 'bear' : 'default'}
        />
        <MetricCard
          label="Top Sector Exposure"
          value={topSector ? `${topSector.weightPct}%` : '—'}
          subValue={topSector?.sector}
          tone={topSector?.weightPct > 40 ? 'bear' : 'default'}
        />
        <MetricCard
          label="Portfolio Volatility"
          value={`${risk.weightedVolatilityPct ?? 0}%`}
          subValue="Weighted ATR"
        />
        <MetricCard
          label="Largest Loser"
          value={weakest ? `${fmt(weakest.pnlPct, 1)}%` : '—'}
          subValue={weakest ? `${weakest.symbol} (₹${fmtPrice(Math.abs(weakest.pnlRs))})` : null}
          tone={weakest && weakest.pnlPct < 0 ? 'bear' : 'bull'}
        />
      </div>

      {risk.warnings?.length > 0 && (
        <div className="space-y-2">
          {risk.warnings.map((w, i) => (
            <div
              key={i}
              className="rounded-xl border border-[#C75C56]/25 bg-[#fdf5f5] px-3.5 py-2.5 text-[12.5px] text-bear"
            >
              {w}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
