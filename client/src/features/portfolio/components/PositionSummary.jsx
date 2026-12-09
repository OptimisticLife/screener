import React from 'react';
import { MetricCard } from './MetricCard.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function PositionSummary({ holding }) {
  const isPos = holding.pnlRs >= 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <MetricCard label="Quantity" value={holding.qty} />
      <MetricCard label="Average Price" value={`₹${fmtPrice(holding.avgBuyPrice)}`} />
      <MetricCard label="Invested" value={`₹${fmtPrice(holding.investedValue)}`} />
      <MetricCard label="Current Value" value={`₹${fmtPrice(holding.currentValue)}`} />
      <MetricCard
        label="Unrealized P&L"
        value={`${isPos ? '+' : '-'}₹${fmtPrice(Math.abs(holding.pnlRs))}`}
        subValue={`${isPos ? '+' : ''}${fmt(holding.pnlPct, 2)}%`}
        tone={isPos ? 'bull' : 'bear'}
      />
      <MetricCard
        label="Break-Even"
        value={`₹${fmtPrice(holding.avgBuyPrice)}`}
        subValue={holding.breakEvenGainNeededPct > 0 ? `+${holding.breakEvenGainNeededPct}% needed` : 'In Profit'}
      />
    </div>
  );
}
