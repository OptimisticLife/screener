import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';
import { PeriodSelector } from './PeriodSelector.jsx';
import { StockLogo } from './StockLogo.jsx';
import { StockSparkline } from './StockSparkline.jsx';
import { getMarketMovers, getSparklineData } from '../utils/intelligence.js';
import { fmt, fmtPrice, fmtVol } from '../../../utils/formatters.js';

export function MarketMovers({ stocks = [], onSelectStock }) {
  const [tab, setTab] = useState('gainers');
  const [period, setPeriod] = useState('1D');

  const movers = useMemo(
    () => getMarketMovers(stocks, period, tab),
    [stocks, period, tab]
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div className="flex w-full items-center justify-between gap-3">
          <CardTitle>Market Movers</CardTitle>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="p-0.5">
              <TabsTrigger value="gainers" className="px-3 py-1 text-[11px]">Gainers</TabsTrigger>
              <TabsTrigger value="losers" className="px-3 py-1 text-[11px]">Losers</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>

      <CardContent className="pt-2">
        {movers.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            No {tab} found for {period}.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {movers.map(({ stock, pct, price, absChange }) => {
              const isPos = pct >= 0;
              const vol = stock.volume || stock.indicators?.volume || 0;
              const spark = getSparklineData(stock, period);

              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => onSelectStock(stock)}
                  className="grid w-full grid-cols-[minmax(0,1fr)_120px] items-center gap-3 py-3 text-left transition-colors hover:bg-subtle/35 px-2 -mx-2 rounded-xl cursor-pointer md:grid-cols-[minmax(0,1fr)_72px_124px]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <StockLogo symbol={stock.symbol} />
                    <div className="min-w-0">
                      <div className="text-[15px] font-normal text-ink">{stock.symbol}</div>
                      <div className="truncate text-[13px] font-light text-ink-secondary">
                        {stock.name || stock.symbol}
                      </div>
                    </div>
                  </div>

                  <div className="hidden justify-center md:flex">
                    <StockSparkline data={spark} positive={isPos} width={64} height={24} />
                  </div>

                  <div className="text-right">
                    <div className="ds-num text-[16px] font-normal text-ink">
                      ₹{fmtPrice(price)}
                    </div>
                    <div className={`ds-num text-[13px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
                      {isPos ? '+' : ''}{fmt(absChange)} ({isPos ? '+' : ''}{fmt(pct)}%)
                    </div>
                    <div className="ds-num text-[11px] font-light text-ink-muted">
                      Vol {fmtVol(vol)}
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
