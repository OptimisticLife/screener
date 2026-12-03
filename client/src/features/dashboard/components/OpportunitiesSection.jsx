import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { PeriodSelector } from './PeriodSelector.jsx';
import { StockLogo } from './StockLogo.jsx';
import { StockSparkline } from './StockSparkline.jsx';
import { getSparklineData, selectOpportunities } from '../utils/intelligence.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function OpportunitiesSection({ stocks = [], onSelectStock }) {
  const [period, setPeriod] = useState('30D');

  const candidates = useMemo(
    () => selectOpportunities(stocks, period),
    [stocks, period]
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Opportunities</CardTitle>
          <p className="mt-1 text-[13px] font-normal text-ink-secondary">
            Curated research candidates for {period}
          </p>
        </div>

        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>

      <CardContent className="pt-2">
        {candidates.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center">
            <p className="text-[15px] font-normal text-ink">No high-conviction setups for {period}</p>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Try another horizon or inspect Market Movers.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {candidates.map(({ stock, periodReturn, setupLabel }) => {
              const price = stock.price ?? stock.indicators?.latestClose ?? 0;
              const isPos = periodReturn >= 0;
              const spark = getSparklineData(stock, period);

              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => onSelectStock(stock)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_108px] items-center gap-4 py-3.5 text-left transition-colors hover:bg-subtle/35 px-2 -mx-2 rounded-xl cursor-pointer sm:grid-cols-[minmax(0,1fr)_88px_116px]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <StockLogo symbol={stock.symbol} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-normal text-ink">{stock.symbol}</span>
                        {setupLabel && (
                          <span className="text-[11px] font-normal text-accent">{setupLabel}</span>
                        )}
                      </div>
                      <div className="truncate text-[13px] font-light text-ink-secondary">
                        {stock.name || stock.symbol}
                      </div>
                    </div>
                  </div>

                  <div className="hidden justify-center sm:flex">
                    <StockSparkline data={spark} positive={isPos} width={76} height={26} />
                  </div>

                  <div className="text-right">
                    <div className="ds-num text-[16px] font-normal text-ink">
                      ₹{fmtPrice(price)}
                    </div>
                    <div className={`ds-num text-[14px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
                      {isPos ? '+' : ''}{fmt(periodReturn)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
