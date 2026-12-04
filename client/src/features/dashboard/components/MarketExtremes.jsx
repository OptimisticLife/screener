import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';
import { getMarketExtremes } from '../utils/intelligence.js';
import { fmtPrice } from '../../../utils/formatters.js';

const BUCKETS = [
  { id: 'newHighs', label: '52W Highs' },
  { id: 'newLows', label: '52W Lows' },
  { id: 'nearHighs', label: 'Near High' },
  { id: 'nearLows', label: 'Near Low' }
];

export function MarketExtremes({ stocks = [], onSelectStock }) {
  const [bucket, setBucket] = useState('newHighs');
  const [viewAllOpen, setViewAllOpen] = useState(false);

  const extremes = useMemo(() => getMarketExtremes(stocks), [stocks]);
  const list = extremes[bucket] || [];

  return (
    <>
      <Card className="h-full">
        <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              <CardTitle>52-Week Highs & Lows</CardTitle>
              <p className="mt-1 text-[13px] font-normal text-ink-secondary">
                Stocks at or approaching 52-week price extremes
              </p>
            </div>
            {list.length > 5 && (
              <Button variant="ghost" size="sm" onClick={() => setViewAllOpen(true)}>
                View all ({list.length})
              </Button>
            )}
          </div>

          <Tabs value={bucket} onValueChange={setBucket} className="w-full sm:w-auto">
            <TabsList className="grid w-full grid-cols-2 gap-1 rounded-2xl p-1 sm:inline-flex sm:w-auto sm:rounded-full sm:p-0.5">
              {BUCKETS.map((b) => (
                <TabsTrigger
                  key={b.id}
                  value={b.id}
                  className="justify-center whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11px] sm:rounded-full sm:py-1"
                >
                  {b.label} ({extremes[b.id]?.length || 0})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="pt-2">
          {list.length === 0 ? (
            <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
              No stocks currently in this 52-week range.
            </div>
          ) : (
            <div className="divide-y divide-[rgba(24,17,16,0.06)]">
              {list.slice(0, 5).map(({ stock, dist }) => {
                const price = stock.price ?? stock.indicators?.latestClose ?? 0;
                const isHigh = bucket === 'newHighs' || bucket === 'nearHighs';
                return (
                  <button
                    key={stock.symbol}
                    type="button"
                    onClick={() => onSelectStock(stock)}
                    className="flex w-full items-center justify-between py-3 text-left hover:bg-subtle/35 px-2 -mx-2 rounded-xl cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-normal text-ink">{stock.symbol}</div>
                      <div className="truncate text-[13px] font-light text-ink-secondary max-w-[220px]">
                        {stock.name || stock.symbol}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="ds-num text-[16px] font-normal text-ink">₹{fmtPrice(price)}</div>
                      <div className={`ds-num text-[12px] font-light ${isHigh ? 'text-bull' : 'text-bear'}`}>
                        {dist}% from {isHigh ? '52W H' : '52W L'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewAllOpen} onOpenChange={setViewAllOpen}>
        <DialogContent title={BUCKETS.find((b) => b.id === bucket)?.label || '52-Week Extremes'}>
          <div className="max-h-[60vh] divide-y divide-[rgba(24,17,16,0.06)] overflow-y-auto">
            {list.map(({ stock, dist }) => {
              const price = stock.price ?? stock.indicators?.latestClose ?? 0;
              const isHigh = bucket === 'newHighs' || bucket === 'nearHighs';
              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => {
                    setViewAllOpen(false);
                    onSelectStock(stock);
                  }}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-subtle/40 px-2 rounded-lg cursor-pointer"
                >
                  <div>
                    <div className="text-[15px] font-normal text-ink">{stock.symbol}</div>
                    <div className="text-[13px] text-ink-secondary truncate max-w-[200px]">{stock.name || stock.symbol}</div>
                  </div>
                  <div className="text-right">
                    <div className="ds-num text-[15px] font-normal text-ink">₹{fmtPrice(price)}</div>
                    <div className={`ds-num text-[12px] font-normal ${isHigh ? 'text-bull' : 'text-bear'}`}>
                      {dist}% from {isHigh ? '52W H' : '52W L'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
