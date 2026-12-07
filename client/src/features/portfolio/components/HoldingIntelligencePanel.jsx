import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookmarkCheck, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const TABS = [
  { id: 'averaging', label: 'Signal & Averaging' },
  { id: 'technical', label: 'Technical & History' },
  { id: 'fundamental', label: 'Fundamentals & News' },
  { id: 'recovery', label: 'Recovery Scenarios' }
];

const na = (v, suffix = '') => (v != null && v !== '' ? `${v}${suffix}` : 'Unavailable');

export function HoldingIntelligencePanel({
  holding,
  cashBalance = 65000,
  canOpenDetail,
  onOpenDetail,
  onDelete,
  onSavePlan
}) {
  const [tab, setTab] = useState('averaging');
  const [simAmount, setSimAmount] = useState(15000);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSavedMsg, setPlanSavedMsg] = useState('');

  const simResult = useMemo(() => {
    if (!holding || holding.currentPrice <= 0) return null;
    const budget = Math.min(Number(simAmount || 0), Number(cashBalance || 65000));
    const addQty = Math.floor(budget / holding.currentPrice);
    if (addQty <= 0) {
      return {
        addQty: 0,
        addCost: 0,
        newAvg: holding.avgBuyPrice,
        newBreakEvenPct: holding.breakEvenGainNeededPct
      };
    }
    const addCost = +(addQty * holding.currentPrice).toFixed(2);
    const newQty = holding.qty + addQty;
    const newAvg = +((holding.investedValue + addCost) / newQty).toFixed(2);
    const newBreakEvenPct =
      newAvg > holding.currentPrice
        ? +(((newAvg - holding.currentPrice) / holding.currentPrice) * 100).toFixed(1)
        : 0;
    return { addQty, addCost, newAvg, newBreakEvenPct };
  }, [holding, simAmount, cashBalance]);

  if (!holding) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-[13px] text-ink-secondary">
          Select a holding from the table to view AI guidance, 3-scenario averaging, and recovery scenarios.
        </CardContent>
      </Card>
    );
  }

  const snap = holding.technicalSnapshot || {};
  const fund = holding.fundamentals || {};
  const fm = fund.metrics || {};
  const ev = holding.evidence || {};

  const handleSave = async (scenarioName, addQty, entryPrice, addCost, newAvgPrice) => {
    if (!onSavePlan || addQty <= 0) return;
    setSavingPlan(true);
    setPlanSavedMsg('');
    try {
      await onSavePlan({
        symbol: holding.symbol,
        scenario: scenarioName,
        addQty,
        entryPrice,
        addCost,
        newAvgPrice
      });
      setPlanSavedMsg(`Saved ${scenarioName} plan for ${holding.symbol}`);
    } finally {
      setSavingPlan(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div className="flex w-full items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{holding.symbol}</CardTitle>
              <Badge tone={holding.signalTone}>{holding.signal}</Badge>
              <span className="ds-num rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink">
                Conviction {holding.conviction.toFixed(1)}/10
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-ink-secondary truncate">
              {holding.name} · {holding.paceLabel} · {holding.dataFreshness}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canOpenDetail && (
              <button
                type="button"
                onClick={onOpenDetail}
                title="Open Stock Detail"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(24,17,16,0.1)] text-ink-secondary hover:text-ink cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(holding.symbol)}
              title="Remove holding"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(24,17,16,0.1)] text-ink-secondary hover:text-bear cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex w-full overflow-x-auto gap-1.5 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] transition-colors cursor-pointer ${
                tab === t.id ? 'bg-accent text-white' : 'bg-subtle/70 text-ink-secondary hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        {tab === 'averaging' && (
          <>
            {holding.averaging?.warning && (
              <div className="rounded-2xl border border-[#c44536]/30 bg-[#fdf5f5] px-4 py-3 text-[12.5px] text-bear">
                {holding.averaging.warning}
              </div>
            )}

            {/* 8-Point Signal Evidence */}
            <div className="rounded-2xl bg-[#f6f3ee] p-4 border border-[rgba(24,17,16,0.06)] space-y-2.5 text-[12.5px]">
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">AI Signal &amp; Supporting Evidence</div>
              <p className="text-ink leading-relaxed">{ev.whySuggested}</p>
              <div className="grid grid-cols-1 gap-1.5 text-[12px] text-ink-secondary pt-1">
                <div><strong className="font-normal text-ink">Technical:</strong> {ev.technicalEvidence}</div>
                <div><strong className="font-normal text-ink">Fundamental:</strong> {ev.fundamentalEvidence}</div>
                <div><strong className="font-normal text-ink">Market:</strong> {ev.marketConditions}</div>
                <div><strong className="font-normal text-ink">Buy Zone:</strong> {ev.preferredBuyingZone}</div>
                <div><strong className="font-normal text-ink">Next Confirmation:</strong> {ev.nextConfirmationLevel}</div>
                <div><strong className="font-normal text-ink">Downside Risk:</strong> {ev.downsideScenario}</div>
                <div><strong className="font-normal text-ink">Invalidation:</strong> {ev.invalidationConditions}</div>
              </div>
            </div>

            {/* 3-Scenario Smart Averaging Calculator */}
            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">
                Smart Averaging Scenarios (Existing: {holding.qty} @ ₹{fmtPrice(holding.avgBuyPrice)})
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {holding.averaging?.scenarios?.map((sc) => (
                  <div
                    key={sc.key}
                    className="rounded-2xl border border-[rgba(24,17,16,0.08)] bg-surface p-3.5 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-normal text-ink">{sc.label}</span>
                        <span className="ds-num text-[12px] text-accent">₹{fmtPrice(sc.entryPrice)}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">{sc.subtitle}</p>
                      <div className="ds-num mt-2 space-y-0.5 text-[12px] text-ink-secondary">
                        <div>Add: <strong className="font-normal text-ink">{sc.addQty} sh</strong> (₹{fmtPrice(sc.addCost)})</div>
                        <div>New Avg: <strong className="font-normal text-bull">₹{fmtPrice(sc.newAvgPrice)}</strong></div>
                        <div>Break-even: <strong className="font-normal text-ink">+{sc.upsideToBreakEven}%</strong></div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!sc.recommended || savingPlan}
                      onClick={() => handleSave(sc.label, sc.addQty, sc.entryPrice, sc.addCost, sc.newAvgPrice)}
                      className="inline-flex items-center justify-center gap-1 rounded-full border border-accent/40 px-2.5 py-1 text-[11px] text-accent hover:bg-accent-soft/50 disabled:opacity-40 cursor-pointer"
                    >
                      <BookmarkCheck className="h-3 w-3" />
                      <span>Save Plan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Custom Cash Simulator */}
            <div className="border-t border-[rgba(24,17,16,0.06)] pt-4 space-y-2.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-ink-secondary">Custom Simulation (Available: ₹{fmtPrice(cashBalance)})</span>
                <span className="ds-num text-accent">₹{fmtPrice(simAmount)}</span>
              </div>
              <input
                type="range"
                min="2000"
                max={Math.max(5000, Math.round(cashBalance || 65000))}
                step="1000"
                value={Math.min(simAmount, Math.max(5000, cashBalance || 65000))}
                onChange={(e) => setSimAmount(Number(e.target.value))}
                className="w-full accent-[#8f4a32] cursor-pointer"
              />
              {simResult && (
                <div className="ds-num flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-subtle/50 px-3 py-2.5 text-[12px]">
                  <span>Buy <strong>{simResult.addQty}</strong> shares (₹{fmtPrice(simResult.addCost)})</span>
                  <span>New Avg: <strong>₹{fmtPrice(simResult.newAvg)}</strong> (+{simResult.newBreakEvenPct}% to break even)</span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={simResult.addQty <= 0 || savingPlan}
                    onClick={() => handleSave('Custom', simResult.addQty, holding.currentPrice, simResult.addCost, simResult.newAvg)}
                  >
                    Save
                  </Button>
                </div>
              )}
              {planSavedMsg && <div className="text-[12px] text-bull">{planSavedMsg}</div>}
            </div>
          </>
        )}

        {tab === 'technical' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-[12.5px]">
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">State</div>
                <div className="mt-0.5 text-ink">{snap.technicalState || 'Sideways'}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">RSI (14)</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.rsi14)}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">MACD / Signal</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.macdLine)} / {na(snap.macdSignal)}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">RVol (20D)</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.relVol, 'x')}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">EMA 20 / 50 / 200</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.ema20)} / {na(snap.ema50)} / {na(snap.ema200)}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">SMA 50 / 200</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.sma50)} / {na(snap.sma200)}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">Bollinger Bands</div>
                <div className="ds-num mt-0.5 text-ink">{na(snap.bbLower)} – {na(snap.bbUpper)}</div>
              </div>
              <div className="rounded-xl bg-subtle/40 p-3">
                <div className="text-[11px] text-ink-muted">20D Support / Res</div>
                <div className="ds-num mt-0.5 text-ink">₹{na(snap.support20)} / ₹{na(snap.resistance20)}</div>
              </div>
            </div>

            {holding.recentPastPicks?.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] uppercase tracking-[0.05em] text-ink-muted">
                  Historical Setup Patterns (Est. {holding.estimatedDaysRange}, {holding.calibratedWinRate}% win-rate)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[rgba(24,17,16,0.06)] text-ink-muted">
                        <th className="py-1.5 font-normal">Entry</th>
                        <th className="py-1.5 font-normal">Price</th>
                        <th className="py-1.5 font-normal">Days</th>
                        <th className="py-1.5 font-normal text-right">Outcome</th>
                      </tr>
                    </thead>
                    <tbody>
                      {holding.recentPastPicks.slice(0, 5).map((p, idx) => (
                        <tr key={idx} className="border-b border-[rgba(24,17,16,0.04)] last:border-0">
                          <td className="ds-num py-1.5 text-ink-secondary">{p.entryDate}</td>
                          <td className="ds-num py-1.5 text-ink">₹{fmtPrice(p.entryPrice)}</td>
                          <td className="ds-num py-1.5 text-ink-secondary">{p.daysTaken}d</td>
                          <td className="py-1.5 text-right">
                            <Badge tone={p.outcome === 'WIN' ? 'bull' : p.outcome === 'LOSS' ? 'bear' : 'neutral'}>
                              {p.outcome} ({p.returnPct >= 0 ? '+' : ''}{p.returnPct}%)
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'fundamental' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-ink-secondary">Fundamental Health ({fund.source})</span>
              <Badge tone={fund.health === 'Strong' ? 'bull' : fund.health === 'Weak' ? 'bear' : 'accent'}>
                {fund.health}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 text-[12.5px]">
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">P/E · P/B</div><div className="ds-num mt-0.5 text-ink">{na(fm.pe)} · {na(fm.pb)}</div></div>
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">EPS (TTM)</div><div className="ds-num mt-0.5 text-ink">{fm.eps != null ? `₹${fm.eps}` : 'Unavailable'}</div></div>
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">Debt / Equity</div><div className="ds-num mt-0.5 text-ink">{na(fm.debtToEquity)}</div></div>
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">ROE · ROCE/ROA</div><div className="ds-num mt-0.5 text-ink">{na(fm.roe, '%')} · {na(fm.roce, '%')}</div></div>
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">Rev · Profit Growth</div><div className="ds-num mt-0.5 text-ink">{na(fm.revenueGrowth, '%')} · {na(fm.profitGrowth, '%')}</div></div>
              <div className="rounded-xl bg-subtle/40 p-2.5"><div className="text-[11px] text-ink-muted">Promoter · Pledge</div><div className="ds-num mt-0.5 text-ink">{na(fm.promoterHolding, '%')} · {na(fm.promoterPledging)}</div></div>
            </div>

            {holding.newsEvidence?.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Recent News Evidence</div>
                {holding.newsEvidence.map((n, i) => (
                  <a
                    key={i}
                    href={n.link}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-xl bg-subtle/40 px-3 py-2 text-[12px] text-ink hover:bg-subtle/75"
                  >
                    <div>{n.title}</div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">{n.source} · {n.timeAgo}</div>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'recovery' && (
          <div className="space-y-3">
            <p className="text-[12px] text-ink-muted">{holding.recoveryScenarios?.disclaimer}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {holding.recoveryScenarios?.scenarios?.map((sc) => (
                <div key={sc.key} className="rounded-2xl border border-[rgba(24,17,16,0.08)] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-normal text-ink">{sc.label}</span>
                    <Badge tone={sc.movePct >= 0 ? 'bull' : 'bear'}>
                      {sc.movePct >= 0 ? '+' : ''}{sc.movePct}%
                    </Badge>
                  </div>
                  <div className="ds-num text-[14px] text-ink">{sc.priceRange}</div>
                  <div className="ds-num text-[12px] text-ink-secondary">
                    Est. Value: ₹{fmtPrice(sc.estPortfolioValue)}
                  </div>
                  <div className={`ds-num text-[12px] ${sc.estPnlRs >= 0 ? 'text-bull' : 'text-bear'}`}>
                    Est. P&amp;L: {sc.estPnlRs >= 0 ? '+' : '-'}₹{fmtPrice(Math.abs(sc.estPnlRs))}
                  </div>
                  <div className="ds-num text-[11px] text-ink-muted">Horizon: {sc.estRecoveryWindow}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
