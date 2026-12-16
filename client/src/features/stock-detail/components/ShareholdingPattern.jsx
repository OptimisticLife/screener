import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt } from '../../../utils/formatters.js';

export function ShareholdingPattern({ shareholding, loading = false }) {
  const prom = shareholding?.promotersPct;
  const inst = shareholding?.institutionsPct;
  const hasData = prom != null || inst != null;
  const publicPct = hasData
    ? Math.max(0, +(100 - (prom || 0) - (inst || 0)).toFixed(2))
    : null;

  const segments = hasData
    ? [
        { label: 'Promoters / Insiders', pct: prom ?? 0, color: '#8f4a32' },
        { label: 'Institutions (FII / DII)', pct: inst ?? 0, color: '#2e7d5b' },
        { label: 'Public & Others', pct: publicPct ?? 0, color: '#d6cdc2' }
      ]
    : [];

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Shareholding Pattern</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Ownership composition across holder categories
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {loading && !shareholding ? (
          <Skeleton height={130} />
        ) : !hasData ? (
          <div className="rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            Shareholding breakdown not yet reported for this symbol.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-subtle">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  style={{ width: `${seg.pct}%`, background: seg.color }}
                  title={`${seg.label}: ${seg.pct}%`}
                />
              ))}
            </div>

            <div className="divide-y divide-[rgba(24,17,16,0.05)]">
              {segments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between py-2.5 text-[13px]">
                  <span className="flex items-center gap-2.5 text-ink-secondary">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: seg.color }} />
                    <span>{seg.label}</span>
                  </span>
                  <span className="ds-num text-[15px] text-ink">{fmt(seg.pct, 1)}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
