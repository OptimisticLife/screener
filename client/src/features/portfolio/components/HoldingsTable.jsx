import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const FILTERS = [
  { id: 'all', label: 'All Holdings' },
  { id: 'profitable', label: 'Profitable Stocks' },
  { id: 'loss', label: 'Loss-Making Stocks' },
  { id: 'strong', label: 'Strong Fundamentals' },
  { id: 'avg', label: 'Averaging Opportunities' },
  { id: 'risk', label: 'High Risk' }
];

export function HoldingsTable({ holdings = [], selectedSymbol, onSelect, loading }) {
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    return holdings.filter((h) => {
      if (filter === 'profitable') return h.pnlRs >= 0;
      if (filter === 'loss') return h.pnlRs < 0;
      if (filter === 'strong') return h.fundamentals?.health === 'Strong';
      if (filter === 'avg') {
        return h.signal === 'STRONG ACCUMULATION OPPORTUNITY' || h.signal === 'ACCUMULATE IN STAGES';
      }
      if (filter === 'risk') {
        return h.fundamentals?.health === 'Weak' || h.signal === 'AVOID ADDING' || h.conviction < 5.5;
      }
      return true;
    });
  }, [holdings, filter]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div>
            <CardTitle>My Holdings ({filtered.length})</CardTitle>
            <p className="mt-0.5 text-[12.5px] text-ink-secondary">
              Click any holding to inspect AI Signal, 3-scenario averaging &amp; recovery outlook
            </p>
          </div>
        </div>

        <div className="flex w-full overflow-x-auto gap-1.5 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-accent text-white'
                  : 'bg-subtle/70 text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {loading && holdings.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-ink-secondary">
            Fetching live prices, 1Y candles, fundamentals &amp; news for your holdings...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-ink-secondary">
            No holdings match the selected filter.
          </div>
        ) : (
          <>
            {/* Mobile Clean Card List (< sm) */}
            <div className="divide-y divide-[rgba(24,17,16,0.06)] sm:hidden">
              {filtered.map((h) => {
                const isSel = selectedSymbol === h.symbol;
                const isPos = h.pnlRs >= 0;
                return (
                  <button
                    key={h.symbol}
                    type="button"
                    onClick={() => onSelect(h.symbol)}
                    className={`w-full py-3 px-2 -mx-2 rounded-xl text-left transition-colors cursor-pointer space-y-2 ${
                      isSel ? 'bg-accent-soft/45' : 'hover:bg-subtle/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <StockLogo symbol={h.symbol} />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-normal text-ink truncate">{h.symbol}</div>
                          <div className="ds-num text-[11.5px] text-ink-secondary truncate">
                            {h.qty} sh · Avg ₹{fmtPrice(h.avgBuyPrice)}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="ds-num text-[14.5px] font-normal text-ink">
                          ₹{fmtPrice(h.currentPrice)}
                        </div>
                        <div className={`ds-num text-[11.5px] ${isPos ? 'text-bull' : 'text-bear'}`}>
                          {isPos ? '+' : '-'}₹{fmtPrice(Math.abs(h.pnlRs))} ({isPos ? '+' : ''}{fmt(h.pnlPct, 1)}%)
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={h.signalTone}>{h.signal}</Badge>
                      <span className="ds-num text-[11px] text-ink-muted">
                        Conviction {h.conviction.toFixed(1)}/10
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop & Tablet Table (sm+) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[rgba(24,17,16,0.06)] text-[11px] uppercase tracking-[0.04em] text-ink-muted">
                    <th className="py-2.5 pr-3 font-normal">Stock</th>
                    <th className="py-2.5 px-2 font-normal text-right">Qty</th>
                    <th className="py-2.5 px-2 font-normal text-right">Avg Price</th>
                    <th className="py-2.5 px-2 font-normal text-right">Current</th>
                    <th className="py-2.5 px-2 font-normal text-right hidden md:table-cell">Invested</th>
                    <th className="py-2.5 px-2 font-normal text-right hidden md:table-cell">Cur. Value</th>
                    <th className="py-2.5 px-2 font-normal text-right">P&amp;L</th>
                    <th className="py-2.5 px-2 font-normal text-right">P&amp;L %</th>
                    <th className="py-2.5 pl-3 font-normal">AI Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(24,17,16,0.05)]">
                  {filtered.map((h) => {
                    const isSel = selectedSymbol === h.symbol;
                    const isPos = h.pnlRs >= 0;
                    return (
                      <tr
                        key={h.symbol}
                        onClick={() => onSelect(h.symbol)}
                        className={`transition-colors cursor-pointer ${
                          isSel ? 'bg-accent-soft/45' : 'hover:bg-subtle/40'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <StockLogo symbol={h.symbol} />
                            <div className="min-w-0">
                              <div className="font-normal text-ink">{h.symbol}</div>
                              <div className="max-w-[140px] truncate text-[11.5px] font-light text-ink-secondary">
                                {h.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="ds-num py-3 px-2 text-right text-ink">{h.qty}</td>
                        <td className="ds-num py-3 px-2 text-right text-ink-secondary">₹{fmtPrice(h.avgBuyPrice)}</td>
                        <td className="ds-num py-3 px-2 text-right text-ink">
                          <div>₹{fmtPrice(h.currentPrice)}</div>
                          <div className={`text-[10.5px] ${h.dayChangePct >= 0 ? 'text-bull' : 'text-bear'}`}>
                            {h.dayChangePct >= 0 ? '+' : ''}{fmt(h.dayChangePct, 2)}%
                          </div>
                        </td>
                        <td className="ds-num py-3 px-2 text-right text-ink-secondary hidden md:table-cell">
                          ₹{fmtPrice(h.investedValue)}
                        </td>
                        <td className="ds-num py-3 px-2 text-right text-ink hidden md:table-cell">
                          ₹{fmtPrice(h.currentValue)}
                        </td>
                        <td className={`ds-num py-3 px-2 text-right ${isPos ? 'text-bull' : 'text-bear'}`}>
                          {isPos ? '+' : '-'}₹{fmtPrice(Math.abs(h.pnlRs))}
                        </td>
                        <td className={`ds-num py-3 px-2 text-right ${isPos ? 'text-bull' : 'text-bear'}`}>
                          {isPos ? '+' : ''}{fmt(h.pnlPct, 2)}%
                        </td>
                        <td className="py-3 pl-3">
                          <Badge tone={h.signalTone}>{h.signal}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
