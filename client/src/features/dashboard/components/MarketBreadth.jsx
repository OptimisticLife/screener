import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { getMarketBreadth } from '../utils/intelligence.js';

export function MarketBreadth({ stocks = [], indexLabel = 'NIFTY 500' }) {
  const breadth = useMemo(() => getMarketBreadth(stocks, '1D'), [stocks]);

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Market Breadth</CardTitle>
          <p className="mt-1 text-[13px] font-normal text-ink-secondary">
            1D advance-decline distribution across {indexLabel}
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-subtle">
          <div className="bg-bull/85" style={{ width: `${breadth.advPct}%` }} title={`Advancing: ${breadth.advancing}`} />
          <div className="bg-ink-muted/35" style={{ width: `${breadth.uncPct}%` }} title={`Unchanged: ${breadth.unchanged}`} />
          <div className="bg-bear/85" style={{ width: `${breadth.decPct}%` }} title={`Declining: ${breadth.declining}`} />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Advancing</div>
            <div className="ds-num mt-1.5 text-[28px] font-light tracking-tight text-bull">
              {breadth.advancing}
            </div>
            <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.advPct}%</div>
          </div>

          <div>
            <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Declining</div>
            <div className="ds-num mt-1.5 text-[28px] font-light tracking-tight text-bear">
              {breadth.declining}
            </div>
            <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.decPct}%</div>
          </div>

          <div>
            <div className="text-[11px] font-normal uppercase tracking-[0.04em] text-ink-muted">Unchanged</div>
            <div className="ds-num mt-1.5 text-[28px] font-light tracking-tight text-ink">
              {breadth.unchanged}
            </div>
            <div className="ds-num mt-0.5 text-[13px] font-normal text-ink-secondary">{breadth.uncPct}%</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
