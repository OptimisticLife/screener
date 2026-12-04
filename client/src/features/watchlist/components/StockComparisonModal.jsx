import React from 'react';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';
import { getReturnForPeriod } from '../../dashboard/utils/intelligence.js';
import { cleanSector, fmt, fmtPrice } from '../../../utils/formatters.js';

export function StockComparisonModal({ open, onOpenChange, stocks = [], plans = {}, onSelectStock }) {
  if (!stocks || stocks.length < 2) return null;

  const rows = [
    {
      label: 'Current Price',
      render: (s) => `₹${fmtPrice(s.price ?? s.indicators?.latestClose ?? 0)}`
    },
    {
      label: '1D Change',
      render: (s) => {
        const v = getReturnForPeriod(s, '1D');
        return (
          <span className={v >= 0 ? 'text-bull' : 'text-bear'}>
            {v >= 0 ? '+' : ''}{fmt(v)}%
          </span>
        );
      }
    },
    {
      label: '1M Return',
      render: (s) => {
        const v = getReturnForPeriod(s, '1M');
        return (
          <span className={v >= 0 ? 'text-bull' : 'text-bear'}>
            {v >= 0 ? '+' : ''}{fmt(v)}%
          </span>
        );
      }
    },
    {
      label: '1Y Return',
      render: (s) => {
        const v = getReturnForPeriod(s, '1Y');
        return (
          <span className={v >= 0 ? 'text-bull' : 'text-bear'}>
            {v >= 0 ? '+' : ''}{fmt(v)}%
          </span>
        );
      }
    },
    {
      label: 'Market Cap',
      render: (s) => (s.mcap ? `₹${fmt(s.mcap, 0)} Cr` : '—')
    },
    {
      label: 'Weekly RSI',
      render: (s) => {
        const rsi = s.indicators?.weeklyRSI || s.indicators?.rsi14;
        return rsi ? fmt(rsi, 1) : '—';
      }
    },
    {
      label: 'Sector',
      render: (s) => cleanSector(s.sector || 'General')
    },
    {
      label: 'Planned Entry',
      render: (s) => (plans[s.symbol]?.entryPrice ? `₹${fmtPrice(plans[s.symbol].entryPrice)}` : '—')
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Compare Shortlisted Stocks" className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[rgba(24,17,16,0.08)]">
                <th className="py-2.5 pr-4 text-[11px] uppercase tracking-[0.06em] font-normal text-ink-muted">
                  Metric
                </th>
                {stocks.map((s) => (
                  <th key={s.symbol} className="py-2.5 px-3 text-right font-normal">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onSelectStock(s);
                      }}
                      className="text-right hover:text-accent cursor-pointer"
                    >
                      <div className="ds-num text-[13.5px] text-ink">{s.symbol}</div>
                      <div className="text-[11px] text-ink-muted truncate max-w-[110px]">
                        {s.name || s.symbol}
                      </div>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(24,17,16,0.06)]">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="py-2.5 pr-4 text-[12.5px] text-ink-secondary whitespace-nowrap">
                    {r.label}
                  </td>
                  {stocks.map((s) => (
                    <td key={s.symbol} className="py-2.5 px-3 text-right ds-num text-[13px] text-ink whitespace-nowrap">
                      {r.render(s)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
