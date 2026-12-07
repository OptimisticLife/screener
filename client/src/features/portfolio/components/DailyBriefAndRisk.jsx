import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function DailyBriefAndRisk({
  dailyBrief = {},
  risk = {},
  globalContext = {},
  reportHistory = [],
  savedPlans = []
}) {
  const ts = dailyBrief.generatedAt
    ? new Date(dailyBrief.generatedAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Just now';

  return (
    <div className="space-y-5">
      {/* Global Macro Strip */}
      {globalContext?.items?.length > 0 && (
        <Card>
          <CardContent className="pt-4">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.05em] text-ink-muted">
              <span>Global &amp; Domestic Macro Context (Yahoo Finance)</span>
              <span>{new Date(globalContext.fetchedAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })} IST</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
              {globalContext.items.map((m) => (
                <div key={m.id} className="rounded-xl bg-subtle/40 px-2.5 py-2">
                  <div className="text-[10.5px] text-ink-muted truncate">{m.label}</div>
                  <div className="ds-num text-[13px] text-ink">
                    {m.available ? m.price.toLocaleString('en-IN') : 'Unavailable'}
                  </div>
                  {m.available && (
                    <div className={`ds-num text-[11px] ${m.changePct >= 0 ? 'text-bull' : 'text-bear'}`}>
                      {m.changePct >= 0 ? '+' : ''}{fmt(m.changePct, 2)}%
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Today's Portfolio Brief */}
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
            <div>
              <CardTitle>Today&apos;s Portfolio Brief</CardTitle>
              <p className="mt-1 text-[12px] text-ink-muted">Generated {ts} IST</p>
            </div>
            <Badge tone="accent">Daily AI Report</Badge>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-[12.5px]">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">Best Today</div>
                <div className="mt-0.5 text-ink">{dailyBrief.bestPerforming?.symbol || '—'}</div>
                {dailyBrief.bestPerforming && (
                  <div className="ds-num text-[11.5px] text-bull">
                    {dailyBrief.bestPerforming.dayChangePct >= 0 ? '+' : ''}{dailyBrief.bestPerforming.dayChangePct}% today
                  </div>
                )}
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">Weakest Holding</div>
                <div className="mt-0.5 text-ink">{dailyBrief.weakestHolding?.symbol || '—'}</div>
                {dailyBrief.weakestHolding && (
                  <div className="ds-num text-[11.5px] text-bear">
                    {dailyBrief.weakestHolding.pnlPct}% overall
                  </div>
                )}
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">Best Accumulation</div>
                <div className="mt-0.5 text-ink">{dailyBrief.bestAccumulation?.symbol || 'None right now'}</div>
                {dailyBrief.bestAccumulation && (
                  <div className="ds-num text-[11px] text-bull">Zone: {dailyBrief.bestAccumulation.zone}</div>
                )}
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">Avoid Averaging</div>
                <div className="mt-0.5 text-ink">{dailyBrief.avoidAveraging?.symbol || 'None flagged'}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#f6f3ee] p-3 text-ink-secondary">
              <strong className="font-normal text-ink">Capital Action: </strong>
              {dailyBrief.suggestedCashAction}
            </div>

            {reportHistory.length > 0 && (
              <div className="pt-1">
                <div className="mb-1.5 text-[11px] uppercase tracking-[0.05em] text-ink-muted">Daily Analysis History</div>
                <div className="space-y-1">
                  {reportHistory.slice(0, 4).map((r) => (
                    <div key={r.date} className="ds-num flex items-center justify-between text-[11.5px] text-ink-secondary">
                      <span>{r.date}</span>
                      <span>₹{fmtPrice(r.totalCurrent)} ({r.totalPnlPct >= 0 ? '+' : ''}{r.totalPnlPct}%)</span>
                      <span>Best: {r.bestSymbol || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Portfolio Risk Management + Saved Plans */}
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
            <div>
              <CardTitle>Portfolio Risk Management</CardTitle>
              <p className="mt-1 text-[12px] text-ink-secondary">
                Concentration, weighted volatility &amp; saved investment plans
              </p>
            </div>
            <span className="ds-num text-[12px] text-ink-muted">
              Avg ATR: {risk.weightedVolatilityPct ?? 2.5}%
            </span>
          </CardHeader>
          <CardContent className="pt-4 space-y-4 text-[12.5px]">
            {risk.warnings?.length > 0 && (
              <div className="space-y-1.5">
                {risk.warnings.map((w, i) => (
                  <div key={i} className="rounded-xl border border-[#c44536]/25 bg-[#fdf5f5] px-3 py-2 text-[12px] text-bear">
                    {w}
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 text-[11px] uppercase tracking-[0.05em] text-ink-muted">Stock Concentration</div>
              <div className="space-y-2">
                {risk.stockExposure?.slice(0, 5).map((s) => (
                  <div key={s.symbol} className="space-y-1">
                    <div className="ds-num flex justify-between text-[12px]">
                      <span className="text-ink">{s.symbol}</span>
                      <span className="text-ink-secondary">{s.weightPct}% (₹{fmtPrice(s.value)})</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-subtle overflow-hidden">
                      <div className="h-full bg-accent/80" style={{ width: `${Math.min(100, s.weightPct)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {savedPlans.length > 0 && (
              <div className="border-t border-[rgba(24,17,16,0.06)] pt-3">
                <div className="mb-1.5 text-[11px] uppercase tracking-[0.05em] text-ink-muted">Saved Investment Plans</div>
                <div className="space-y-1.5">
                  {savedPlans.slice(0, 4).map((p) => (
                    <div key={p.id} className="ds-num flex items-center justify-between text-[12px] text-ink-secondary">
                      <span><strong className="font-normal text-ink">{p.symbol}</strong> ({p.scenario})</span>
                      <span>+{p.addQty} sh @ ₹{fmtPrice(p.entryPrice)} → Avg ₹{fmtPrice(p.newAvgPrice)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
