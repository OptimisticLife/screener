import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt, fmtMktCapCr, fmtPrice, fmtVol } from '../../../utils/formatters.js';

function MetricGroup({ title, items }) {
  return (
    <div>
      <div className="mb-3 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
        {title}
      </div>
      <div className="divide-y divide-[rgba(24,17,16,0.05)]">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between py-2.5 text-[13px]">
            <span className="text-ink-secondary">{item.label}</span>
            <span className="ds-num text-[14px] text-ink">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function KeyMetrics({ stock, details, loading }) {
  const ind = stock.indicators || {};
  const val = details?.valuation || {};
  const fh = details?.financialHealth || {};
  const tr = details?.tradingInfo || {};

  const mcap = val.marketCap || stock.marketCap || stock.mcap || ind.marketCap || 0;
  const pe = val.pe ?? stock.pe ?? ind.pe ?? null;
  const pb = val.pb ?? null;
  const eps = val.eps ?? null;
  const bookVal = val.bookValue ?? null;
  const forwardPe = val.forwardPe ?? null;

  const w52H = tr.week52High || ind.week52High || null;
  const w52L = tr.week52Low || ind.week52Low || null;
  const price = stock.price ?? ind.latestClose ?? 0;
  const rangePct = w52H && w52L && w52H > w52L
    ? Math.min(100, Math.max(0, ((price - w52L) / (w52H - w52L)) * 100))
    : null;

  const valuationItems = [
    { label: 'Market Cap', value: mcap ? fmtMktCapCr(mcap) : '—' },
    { label: 'P/E Ratio', value: pe ? fmt(pe, 1) : '—' },
    { label: 'Forward P/E', value: forwardPe ? fmt(forwardPe, 1) : '—' },
    { label: 'P/B Ratio', value: pb ? fmt(pb, 2) : '—' },
    { label: 'EPS (TTM)', value: eps != null ? `₹${fmt(eps, 2)}` : '—' },
    { label: 'Book Value', value: bookVal != null ? `₹${fmt(bookVal, 2)}` : '—' }
  ];

  const healthItems = [
    { label: 'ROE', value: fh.roe != null ? `${fmt(fh.roe, 1)}%` : '—' },
    { label: 'ROA', value: fh.roa != null ? `${fmt(fh.roa, 1)}%` : '—' },
    { label: 'Operating Margin', value: fh.operatingMargin != null ? `${fmt(fh.operatingMargin, 1)}%` : '—' },
    { label: 'Net Profit Margin', value: fh.profitMargin != null ? `${fmt(fh.profitMargin, 1)}%` : '—' },
    { label: 'Debt / Equity', value: fh.debtToEquity != null ? fmt(fh.debtToEquity, 2) : '—' },
    { label: 'Current Ratio', value: fh.currentRatio != null ? fmt(fh.currentRatio, 2) : '—' }
  ];

  const freeFloatPct =
    tr.sharesFloat && tr.sharesOutstanding
      ? `${((tr.sharesFloat / tr.sharesOutstanding) * 100).toFixed(1)}%`
      : '—';

  const tradingItems = [
    { label: '52-Week High', value: w52H ? `₹${fmtPrice(w52H)}` : '—' },
    { label: '52-Week Low', value: w52L ? `₹${fmtPrice(w52L)}` : '—' },
    { label: "Today's Volume", value: fmtVol(tr.todayVolume || stock.volume || ind.volume) },
    { label: 'Average Volume', value: fmtVol(tr.avgVolume) },
    { label: 'Free Float', value: freeFloatPct },
    { label: 'Beta', value: tr.beta != null ? fmt(tr.beta, 2) : '—' }
  ];

  return (
    <Card>
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Key Metrics</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Valuation, financial health, and trading liquidity
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        {rangePct != null && (
          <div className="rounded-2xl bg-subtle/45 p-4">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span>52-Week Range</span>
              <span className="ds-num">
                ₹{fmtPrice(w52L)} — ₹{fmtPrice(w52H)}
              </span>
            </div>
            <div className="relative mt-3 h-1.5 w-full rounded-full bg-subtle">
              <div className="h-full rounded-full bg-accent/25" style={{ width: `${rangePct}%` }} />
              <div
                className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent"
                style={{ left: `${rangePct}%` }}
              />
            </div>
          </div>
        )}

        {loading && !details ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Skeleton height={180} />
            <Skeleton height={180} />
            <Skeleton height={180} />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <MetricGroup title="Valuation" items={valuationItems} />
            <MetricGroup title="Financial Health" items={healthItems} />
            <MetricGroup title="Trading Info" items={tradingItems} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
