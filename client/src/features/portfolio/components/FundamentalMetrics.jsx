import React from 'react';
import { Badge } from '../../../components/ui/badge.jsx';

const na = (v, s = '') => (v != null && v !== '' ? `${v}${s}` : 'Unavailable');

export function FundamentalMetrics({ holding }) {
  const fund = holding.fundamentals || {};
  const fm = fund.metrics || {};

  const cells = [
    ['Revenue Growth', na(fm.revenueGrowth, '%')],
    ['Profit Growth', na(fm.profitGrowth, '%')],
    ['Operating Margin', na(fm.operatingMargin, '%')],
    ['Debt / Equity', na(fm.debtToEquity)],
    ['P/E · P/B', `${na(fm.pe)} · ${na(fm.pb)}`],
    ['ROE · ROCE', `${na(fm.roe, '%')} · ${na(fm.roce, '%')}`]
  ];

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-normal text-ink">Fundamental Intelligence</h3>
        <Badge tone={fund.health === 'Strong' ? 'bull' : fund.health === 'Weak' ? 'bear' : 'accent'}>
          {fund.health || 'Average'}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cells.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[#F7F5F0] p-3">
            <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">{k}</div>
            <div className="ds-num mt-1 text-[13px] text-ink">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
