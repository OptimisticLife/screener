import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { StockLogo } from './StockLogo.jsx';
import { StockSparkline } from './StockSparkline.jsx';
import { getSparklineData, selectOpportunities } from '../utils/intelligence.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function OpportunitiesSection({ stocks = [], onSelectStock }) {
  const candidates = useMemo(() => selectOpportunities(stocks), [stocks]);

  return (
    <Card className="h-full flex flex-col overflow-hidden">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Opportunities</CardTitle>
          <p className="mt-1 text-[13px] font-normal text-ink-secondary">
            Stocks ranked by conviction &amp; exit horizon
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-2 pb-4 flex-1 flex flex-col min-h-0">
        {candidates.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center">
            <p className="text-[15px] font-normal text-ink">No conviction &gt; 6.0 setups right now</p>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Waiting for setups to pass trend, pace, and win-rate gates.
            </p>
          </div>
        ) : (
          <>
          <div className="relative flex-1 min-h-[340px]">
            <div className="thin-scrollbar max-h-[340px] sm:max-h-none sm:absolute sm:inset-0 overflow-y-auto divide-y divide-[rgba(24,17,16,0.06)] pr-1.5 pb-6">
            {candidates.map(({
              stock,
              conviction,
              setupLabel,
              paceLabel,
              targetPct,
              estimatedDaysRange
            }) => {
              const price = stock.price ?? stock.indicators?.latestClose ?? 0;
              const isHigh = conviction >= 7.0;
              const spark = getSparklineData(stock, '30D');
              const daysClean = String(estimatedDaysRange || '5 - 9 Days')
                .replace(/\s*Days?/i, 'd')
                .replace(/\s*-\s*/g, '–');

              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => onSelectStock(stock)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2.5 sm:py-3.5 text-left transition-colors hover:bg-subtle/35 px-2 -mx-2 rounded-xl cursor-pointer sm:grid-cols-[minmax(0,1fr)_88px_156px] sm:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <StockLogo symbol={stock.symbol} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14.5px] sm:text-[15px] font-normal text-ink truncate">
                          {stock.symbol}
                        </span>
                        {(paceLabel || setupLabel) && (
                          <span className="hidden sm:inline-block shrink-0 rounded-full bg-subtle/80 px-2 py-0.5 text-[10.5px] font-normal text-ink-secondary">
                            {paceLabel || setupLabel}
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[12px] font-light text-ink-secondary">
                        {stock.name || stock.symbol}
                      </div>
                    </div>
                  </div>

                  <div className="hidden justify-center sm:flex">
                    <StockSparkline data={spark} positive={isHigh} width={76} height={26} />
                  </div>

                  <div className="text-right">
                    <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                      <span className="ds-num text-[14.5px] sm:text-[15px] font-normal text-ink">
                        ₹{fmtPrice(price)}
                      </span>
                      <span
                        className={`ds-num rounded-full px-1.5 sm:px-2 py-0.5 text-[10.5px] sm:text-[11px] font-normal ${
                          isHigh
                            ? 'bg-[#e9f5ef] text-bull'
                            : 'bg-accent-soft text-accent'
                        }`}
                        title="Conviction Score (out of 10)"
                      >
                        {conviction.toFixed(1)}
                      </span>
                    </div>
                    <div className="ds-num mt-0.5 text-[11.5px] sm:text-[12px] font-normal text-bull">
                      <span className="sm:hidden">+{fmt(targetPct, 1)}% · {daysClean}</span>
                      <span className="hidden sm:inline">Est. +{fmt(targetPct, 1)}% in {daysClean}</span>
                    </div>
                  </div>
                </button>
              );
            })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-surface via-surface/80 to-transparent"
            />
          </div>
          <div className="ds-num pt-2.5 text-[12px] font-light text-ink-muted shrink-0">
            {candidates.length} opportunities above 6.0 conviction
          </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
