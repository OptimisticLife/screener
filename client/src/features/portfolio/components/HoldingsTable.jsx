import React, { useMemo, useState } from 'react';
import { Badge } from '../../../components/ui/badge.jsx';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { mapShortDecision } from './ActionCard.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function HoldingsTable({ holdings = [], onOpenDetail, loading }) {
  const [sortKey, setSortKey] = useState('currentValue');
  const [sortDir, setSortDir] = useState('desc');

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const rows = useMemo(() => {
    return [...holdings].sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'symbol') return mult * a.symbol.localeCompare(b.symbol);
      return mult * (Number(a[sortKey] || 0) - Number(b[sortKey] || 0));
    });
  }, [holdings, sortKey, sortDir]);

  const sortArrow = (key) => (sortKey === key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : '');

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-normal text-ink">
          My Holdings <span className="ds-num text-[#858585]">({rows.length})</span>
        </h2>
      </div>

      {loading && holdings.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-[#858585]">Loading holdings...</div>
      ) : rows.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-[#858585]">No matching holdings found.</div>
      ) : (
        <>
          {/* Mobile List (< sm) */}
          <div className="divide-y divide-[#ECEAE5] sm:hidden">
            {rows.map((h) => {
              const { tag, tone } = mapShortDecision(h.signal);
              const isPos = h.pnlRs >= 0;
              return (
                <button
                  key={h.symbol}
                  type="button"
                  onClick={() => onOpenDetail(h.symbol)}
                  className="w-full py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <StockLogo symbol={h.symbol} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-normal text-ink">{h.symbol}</span>
                        <Badge tone={tone}>{tag}</Badge>
                      </div>
                      <div className="ds-num mt-0.5 text-[11.5px] text-[#858585] truncate">
                        {h.qty} sh · Avg ₹{fmtPrice(h.avgBuyPrice)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="ds-num text-[14px] text-ink">₹{fmtPrice(h.currentPrice)}</div>
                    <div className={`ds-num text-[11.5px] ${isPos ? 'text-bull' : 'text-bear'}`}>
                      {isPos ? '+' : ''}{fmt(h.pnlPct, 2)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Compact Desktop Table (sm+) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#ECEAE5] text-[11px] uppercase tracking-[0.05em] text-[#858585]">
                  <th className="py-2.5 pr-3 font-normal cursor-pointer" onClick={() => toggleSort('symbol')}>
                    Stock{sortArrow('symbol')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right cursor-pointer" onClick={() => toggleSort('qty')}>
                    Qty{sortArrow('qty')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right cursor-pointer" onClick={() => toggleSort('avgBuyPrice')}>
                    Avg Price{sortArrow('avgBuyPrice')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right cursor-pointer" onClick={() => toggleSort('currentPrice')}>
                    Current{sortArrow('currentPrice')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right hidden lg:table-cell cursor-pointer" onClick={() => toggleSort('investedValue')}>
                    Invested{sortArrow('investedValue')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right cursor-pointer" onClick={() => toggleSort('currentValue')}>
                    Value{sortArrow('currentValue')}
                  </th>
                  <th className="py-2.5 px-2 font-normal text-right cursor-pointer" onClick={() => toggleSort('pnlPct')}>
                    P&amp;L{sortArrow('pnlPct')}
                  </th>
                  <th className="py-2.5 pl-3 font-normal text-right">AI Signal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5]">
                {rows.map((h) => {
                  const { tag, tone } = mapShortDecision(h.signal);
                  const isPos = h.pnlRs >= 0;

                  return (
                    <tr
                      key={h.symbol}
                      onClick={() => onOpenDetail(h.symbol)}
                      className="h-[54px] hover:bg-[#F7F5F0]/70 transition-colors cursor-pointer"
                    >
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2.5">
                          <StockLogo symbol={h.symbol} />
                          <div className="min-w-0">
                            <div className="font-normal text-ink">{h.symbol}</div>
                            <div className="max-w-[160px] truncate text-[11.5px] text-[#858585]">{h.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="ds-num py-2 px-2 text-right text-ink">{h.qty}</td>
                      <td className="ds-num py-2 px-2 text-right text-[#858585]">₹{fmtPrice(h.avgBuyPrice)}</td>
                      <td className="ds-num py-2 px-2 text-right text-ink">₹{fmtPrice(h.currentPrice)}</td>
                      <td className="ds-num py-2 px-2 text-right text-[#858585] hidden lg:table-cell">
                        ₹{fmtPrice(h.investedValue)}
                      </td>
                      <td className="ds-num py-2 px-2 text-right text-ink">₹{fmtPrice(h.currentValue)}</td>
                      <td className={`ds-num py-2 px-2 text-right ${isPos ? 'text-bull' : 'text-bear'}`}>
                        <div>{isPos ? '+' : '-'}₹{fmtPrice(Math.abs(h.pnlRs))}</div>
                        <div className="text-[11px]">{isPos ? '+' : ''}{fmt(h.pnlPct, 2)}%</div>
                      </td>
                      <td className="py-2 pl-3 text-right">
                        <Badge tone={tone}>{tag} · {h.conviction.toFixed(1)}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
