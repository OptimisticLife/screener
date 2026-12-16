import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Dialog, DialogContent } from '../../../components/ui/dialog.jsx';
import { PeriodSelector } from './PeriodSelector.jsx';
import { getReturnForPeriod, getSectorPerformance } from '../utils/intelligence.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function SectorPerformance({ stocks = [], onSelectStock }) {
  const [period, setPeriod] = useState('1D');
  const [activeSector, setActiveSector] = useState(null);

  const sectors = useMemo(
    () => getSectorPerformance(stocks, period),
    [stocks, period]
  );

  const maxAbs = useMemo(
    () => Math.max(1, ...sectors.map((s) => Math.abs(s.avgReturn))),
    [sectors]
  );

  return (
    <>
      <Card className="h-full">
        <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
          <div className="flex w-full items-center justify-between">
            <div>
              <CardTitle>Sector Performance</CardTitle>
              <p className="mt-1 text-[13px] font-normal text-ink-secondary">
                Average return by sector ({period})
              </p>
            </div>
          </div>
          <PeriodSelector value={period} onChange={setPeriod} />
        </CardHeader>

        <CardContent className="pt-4">
          {sectors.length === 0 ? (
            <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
              Sector breakdown awaiting sync.
            </div>
          ) : (
            <div className="space-y-3">
              {sectors.slice(0, 9).map((item) => {
                const isPos = item.avgReturn >= 0;
                const widthPct = Math.min(100, (Math.abs(item.avgReturn) / maxAbs) * 100);

                return (
                  <button
                    key={item.sector}
                    type="button"
                    onClick={() => setActiveSector(item)}
                    className="w-full rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-subtle/40 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-normal text-ink">
                        {item.sector}
                        <span className="ml-1.5 font-light text-ink-muted">({item.count})</span>
                      </span>
                      <span className={`ds-num font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
                        {isPos ? '+' : ''}{fmt(item.avgReturn)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div
                        className={`h-full rounded-full ${isPos ? 'bg-bull/85' : 'bg-bear/85'}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!activeSector} onOpenChange={(open) => !open && setActiveSector(null)}>
        <DialogContent title={activeSector ? `${activeSector.sector} (${period})` : ''}>
          <div className="max-h-[60vh] divide-y divide-[rgba(24,17,16,0.06)] overflow-y-auto">
            {(activeSector?.stocks || []).slice(0, 30).map((s) => {
              const ret = getReturnForPeriod(s, period);
              const price = s.price ?? s.indicators?.latestClose ?? 0;
              const isPos = ret >= 0;
              return (
                <button
                  key={s.symbol}
                  type="button"
                  onClick={() => {
                    setActiveSector(null);
                    onSelectStock(s);
                  }}
                  className="flex w-full items-center justify-between py-2.5 text-left hover:bg-subtle/40 px-2 rounded-lg cursor-pointer"
                >
                  <div>
                    <div className="text-[15px] font-normal text-ink">{s.symbol}</div>
                    <div className="text-[13px] text-ink-secondary truncate max-w-[200px]">{s.name || s.symbol}</div>
                  </div>
                  <div className="text-right">
                    <div className="ds-num text-[15px] font-normal text-ink">₹{fmtPrice(price)}</div>
                    <div className={`ds-num text-[13px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
                      {isPos ? '+' : ''}{fmt(ret)}%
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
