import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';
import { getEntryStatus } from '../utils/watchlistStore.js';

export function EntryPriceTracker({ stocks = [], plans = {}, onOpenPlan, onSelectStock }) {
  const tracked = stocks
    .filter((s) => Number(plans[s.symbol]?.entryPrice) > 0)
    .map((s) => {
      const price = Number(s.price ?? s.indicators?.latestClose ?? 0);
      const plan = plans[s.symbol];
      const status = getEntryStatus(price, plan);
      const target = Number(plan.targetPrice || 0);
      const stop = Number(plan.stopLoss || 0);
      const targetDist = target > 0 && price > 0 ? (((target - price) / price) * 100).toFixed(1) : null;
      return { stock: s, price, plan, status, target, stop, targetDist };
    })
    .sort((a, b) => Math.abs(a.status?.distPct ?? 999) - Math.abs(b.status?.distPct ?? 999));

  return (
    <Card>
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Entry Price Tracker</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Track the personal price levels you&apos;re waiting for (for planning, not auto-execution).
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {tracked.length === 0 ? (
          <div className="rounded-2xl bg-subtle/45 px-5 py-7 text-center">
            <p className="text-[13.5px] text-ink">No planned entry levels configured yet.</p>
            <p className="mt-1 text-[12.5px] text-ink-secondary">
              Click <span className="text-ink">+ Set entry</span> on any stock above to track planned entry, target, stop-loss, and price alerts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tracked.map(({ stock, price, plan, status, target, stop, targetDist }) => {
              const entry = Number(plan.entryPrice);
              const lowBound = stop > 0 ? Math.min(stop, entry, price) : Math.min(entry, price) * 0.96;
              const highBound = target > 0 ? Math.max(target, entry, price) : Math.max(entry, price) * 1.04;
              const span = Math.max(0.01, highBound - lowBound);
              const currPct = Math.min(100, Math.max(0, ((price - lowBound) / span) * 100));
              const entryPct = Math.min(100, Math.max(0, ((entry - lowBound) / span) * 100));

              return (
                <div
                  key={stock.symbol}
                  className="rounded-2xl border border-[rgba(24,17,16,0.08)] bg-canvas/55 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectStock(stock)}
                      className="text-left min-w-0 cursor-pointer hover:opacity-80"
                    >
                      <div className="text-[14px] text-ink truncate">{stock.name || stock.symbol}</div>
                      <div className="ds-num text-[11.5px] text-ink-muted">{stock.symbol}</div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone={status?.tone || 'neutral'}>
                        {status?.label || 'Monitoring'}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onOpenPlan(stock)}
                        aria-label={`Edit entry plan for ${stock.symbol}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[12px]">
                    <div>
                      <div className="text-ink-muted">Current</div>
                      <div className="ds-num mt-0.5 text-[14px] text-ink">₹{fmtPrice(price)}</div>
                    </div>
                    <div>
                      <div className="text-ink-muted">Planned Entry</div>
                      <div className="ds-num mt-0.5 text-[14px] text-accent">₹{fmtPrice(entry)}</div>
                      <div className="ds-num text-[11px] text-ink-secondary">
                        {status ? `${status.distPct >= 0 ? '+' : ''}${fmt(status.distPct)}%` : '—'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-ink-muted">Target</div>
                      <div className="ds-num mt-0.5 text-[14px] text-bull">
                        {target > 0 ? `₹${fmtPrice(target)}` : '—'}
                      </div>
                      {targetDist != null && (
                        <div className="ds-num text-[11px] text-bull/80">
                          {Number(targetDist) >= 0 ? '+' : ''}{targetDist}%
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Horizontal planning range bar */}
                  <div>
                    <div className="relative h-1.5 w-full rounded-full bg-subtle">
                      <div
                        className="absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
                        style={{ left: `${entryPct}%` }}
                        title={`Planned Entry: ₹${fmtPrice(entry)}`}
                      />
                      <div
                        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ink"
                        style={{ left: `${currPct}%` }}
                        title={`Current: ₹${fmtPrice(price)}`}
                      />
                    </div>
                    <div className="ds-num mt-1.5 flex items-center justify-between text-[10.5px] text-ink-muted">
                      <span>{stop > 0 ? `SL ₹${fmtPrice(stop)}` : `Low ₹${fmtPrice(lowBound)}`}</span>
                      <span>Entry ₹{fmtPrice(entry)}</span>
                      <span>{target > 0 ? `Target ₹${fmtPrice(target)}` : `High ₹${fmtPrice(highBound)}`}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
