import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmt } from '../../../utils/formatters.js';

function computePeriodReturn(candles = [], daysBack) {
  if (!candles || candles.length < 2) return null;
  const last = Number(candles[candles.length - 1].c ?? candles[candles.length - 1].close ?? candles[candles.length - 1][4] ?? 0);
  if (!last) return null;
  const targetIdx = Math.max(0, candles.length - 1 - daysBack);
  const base = Number(candles[targetIdx].c ?? candles[targetIdx].close ?? candles[targetIdx][4] ?? 0);
  if (!base) return null;
  return +(((last - base) / base) * 100).toFixed(2);
}

export function PerformanceSummary({ stock, dailyCandles = [], longCandles = [] }) {
  const [selectedHorizon, setSelectedHorizon] = useState('1Y');

  const returns = useMemo(() => {
    const day = stock.changePercent ?? stock.indicators?.dailyChangePercent ?? null;
    const m1 = stock.monthlyChangePercent ?? stock.indicators?.monthlyChangePercent ?? computePeriodReturn(dailyCandles, 22);
    const w1 = computePeriodReturn(dailyCandles, 5);
    const m3 = computePeriodReturn(dailyCandles, 63);
    const m6 = computePeriodReturn(dailyCandles, 126);
    const y1 = computePeriodReturn(dailyCandles, 250);
    const y3 = longCandles.length >= 156 ? computePeriodReturn(longCandles, 156) : null;
    const y5 = longCandles.length >= 240 ? computePeriodReturn(longCandles, longCandles.length - 1) : null;

    return [
      { label: '1D', val: day },
      { label: '1W', val: w1 },
      { label: '1M', val: m1 },
      { label: '3M', val: m3 },
      { label: '6M', val: m6 },
      { label: '1Y', val: y1 },
      { label: '3Y', val: y3 },
      { label: '5Y', val: y5 }
    ];
  }, [stock, dailyCandles, longCandles]);

  const activeItem = returns.find((r) => r.label === selectedHorizon);
  const activeHasVal = activeItem?.val != null && !isNaN(activeItem.val);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Price Performance</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Cumulative returns across horizons
          </p>
        </div>

        {activeHasVal && (
          <Badge tone={activeItem.val >= 0 ? 'bull' : 'bear'} className="ds-num shrink-0">
            {activeItem.label}: {activeItem.val >= 0 ? '+' : ''}{fmt(activeItem.val)}%
          </Badge>
        )}
      </CardHeader>

      <CardContent className="pt-5 flex-1 flex items-center">
        <div className="w-full grid grid-cols-4 gap-px overflow-hidden rounded-2xl border border-[rgba(24,17,16,0.08)] bg-[rgba(24,17,16,0.08)]">
          {returns.map((item) => {
            const hasVal = item.val != null && !isNaN(item.val);
            const isPos = hasVal && item.val >= 0;
            const isStrong = hasVal && item.val >= 20;
            const isSelected = selectedHorizon === item.label && hasVal;

            return (
              <button
                key={item.label}
                type="button"
                disabled={!hasVal}
                onClick={() => hasVal && setSelectedHorizon(item.label)}
                title={hasVal ? `${item.label} cumulative return` : 'Insufficient listing history'}
                className={`relative flex flex-col items-center justify-center px-1.5 py-4 text-center transition-colors ${
                  !hasVal
                    ? 'bg-subtle/60 text-ink-muted/60 cursor-default'
                    : isSelected
                    ? 'bg-[#f4efe9] cursor-pointer'
                    : isStrong
                    ? 'bg-[#f6faf7] hover:bg-subtle/60 cursor-pointer'
                    : 'bg-surface hover:bg-subtle/40 cursor-pointer'
                }`}
              >
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                  {item.label}
                </span>
                <span
                  className={`ds-num mt-1.5 text-[13px] sm:text-[14.5px] whitespace-nowrap ${
                    !hasVal ? 'text-ink-muted/60' : isPos ? 'text-bull' : 'text-bear'
                  }`}
                >
                  {hasVal ? `${isPos ? '+' : ''}${fmt(item.val)}%` : '—'}
                </span>
                {(isSelected || isStrong) && (
                  <span
                    className={`absolute bottom-0 left-3 right-3 h-[2px] rounded-full ${
                      isPos ? 'bg-bull/60' : 'bg-bear/60'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
