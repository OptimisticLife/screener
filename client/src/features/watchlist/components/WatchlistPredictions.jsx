import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { Button } from '../../../components/ui/button.jsx';
import {
  fetchWatchlistPredictionsAPI,
  runWatchlistPredictionsAPI
} from '../../../services/api.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function WatchlistPredictions({ stocks = [], onSelectStock }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState('upcoming'); // 'upcoming' | 'verified'

  const load = useCallback(async () => {
    if (!stocks.length) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchWatchlistPredictionsAPI();
      setData(res);
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, [stocks.length]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await runWatchlistPredictionsAPI();
      setData(res);
    } finally {
      setRunning(false);
    }
  };

  if (!stocks.length) return null;

  const latest = data?.latest || [];
  const history = data?.history || [];
  const stats = data?.stats || {
    verifiedCount: 0,
    directionHits: 0,
    bandHits: 0,
    totalPoints: 0,
    maxPoints: 0,
    accuracyPct: 0
  };

  const stockMap = new Map(stocks.map((s) => [s.symbol, s]));

  return (
    <Card>
      <CardHeader className="flex-col gap-3.5 border-b border-[rgba(24,17,16,0.05)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <CardTitle>Next-Day Outlook</CardTitle>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-ink-secondary">
            After-hours forecast for next session · Scored on direction &amp; price range
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-full bg-subtle/70 p-0.5">
            <button
              type="button"
              onClick={() => setTab('upcoming')}
              className={`rounded-full px-3 py-1 text-[11.5px] cursor-pointer ${
                tab === 'upcoming' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Active Calls ({latest.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('verified')}
              className={`rounded-full px-3 py-1 text-[11.5px] cursor-pointer ${
                tab === 'verified' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Track Record ({history.length})
            </button>
          </div>

          <Button variant="secondary" size="sm" onClick={handleRun} disabled={running || loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'Updating...' : 'Refresh Outlook'}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {/* Compact Scoreboard Strip */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4 sm:gap-4 rounded-2xl bg-[#f6f3ee] p-4 border border-[rgba(24,17,16,0.06)]">
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.05em] text-ink-muted">Accuracy Score</div>
            <div className="ds-num mt-1 text-[18px] text-ink">
              {stats.totalPoints} <span className="text-[12px] text-ink-muted">/ {stats.maxPoints}</span>
            </div>
          </div>
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.05em] text-ink-muted">Direction Calls</div>
            <div className="ds-num mt-1 text-[18px] text-bull">
              {stats.directionHits} <span className="text-[12px] text-ink-muted">/ {stats.verifiedCount}</span>
            </div>
          </div>
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.05em] text-ink-muted">Range Hits</div>
            <div className="ds-num mt-1 text-[18px] text-accent">
              {stats.bandHits} <span className="text-[12px] text-ink-muted">/ {stats.verifiedCount}</span>
            </div>
          </div>
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.05em] text-ink-muted">Hit Rate</div>
            <div className="ds-num mt-1 text-[18px] text-ink">
              {stats.verifiedCount > 0 ? `${stats.accuracyPct}%` : 'Pending'}
            </div>
          </div>
        </div>

        {loading && !data ? (
          <div className="py-8 text-center text-[13px] text-ink-secondary">
            Preparing next-session outlook for your watchlist...
          </div>
        ) : tab === 'upcoming' ? (
          latest.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-ink-secondary">
              Click &ldquo;Refresh Outlook&rdquo; to generate after-hours calls for your watchlist.
            </div>
          ) : (
            <div className="divide-y divide-[rgba(24,17,16,0.06)]">
              {latest.map((p) => {
                const isPos = p.predictedPct >= 0;
                const match = stockMap.get(p.symbol);
                return (
                  <button
                    key={`${p.symbol}-${p.baseDate}`}
                    type="button"
                    onClick={() => match && onSelectStock(match)}
                    className="block w-full py-4 first:pt-2 last:pb-2 text-left hover:bg-subtle/35 px-2 -mx-2 rounded-xl transition-colors cursor-pointer"
                  >
                    {/* Mobile 2-line layout */}
                    <div className="sm:hidden space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[14.5px] font-normal text-ink">{p.symbol}</span>
                          <Badge tone={isPos ? 'bull' : 'bear'} className="shrink-0">
                            {isPos ? '+' : ''}{fmt(p.predictedPct, 2)}%
                          </Badge>
                        </div>
                        <div className="ds-num text-[14px] text-ink shrink-0">
                          Est. ₹{fmtPrice(p.predictedPrice)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-[12px]">
                        <span className="text-ink-secondary truncate min-w-0">
                          {p.reasons?.[0] || p.paceLabel}
                        </span>
                        <span className="ds-num text-ink-muted shrink-0">
                          Conf. {p.confidence}/10
                        </span>
                      </div>
                    </div>

                    {/* Desktop horizontal layout */}
                    <div className="hidden sm:flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14.5px] font-normal text-ink">{p.symbol}</span>
                          <Badge tone={isPos ? 'bull' : 'bear'}>
                            {isPos ? '+' : ''}{fmt(p.predictedPct, 2)}%
                          </Badge>
                          <span className="ds-num text-[11.5px] text-ink-muted">
                            Range: {p.bandMinPct >= 0 ? '+' : ''}{p.bandMinPct}% to {p.bandMaxPct >= 0 ? '+' : ''}{p.bandMaxPct}%
                          </span>
                        </div>
                        <div className="mt-1 text-[12px] text-ink-secondary truncate max-w-md">
                          {p.reasons?.[0] || p.paceLabel} · Session {p.targetDate}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="ds-num text-[14.5px] text-ink">
                          Est. ₹{fmtPrice(p.predictedPrice)}
                        </div>
                        <div className="ds-num text-[11.5px] text-ink-muted">
                          Prev Close ₹{fmtPrice(p.baseClose)} · Conf. {p.confidence}/10
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : history.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-ink-secondary">
            Verified outcomes will appear here once the next trading day&apos;s candle closes.
          </div>
        ) : (
          <>
            {/* Mobile 2-line list */}
            <div className="divide-y divide-[rgba(24,17,16,0.05)] sm:hidden">
              {history.map((p) => {
                const v = p.verification || {};
                return (
                  <div key={`${p.symbol}-${p.baseDate}`} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[14px] text-ink">{p.symbol}</span>
                        <span className="ds-num ml-2 text-[12px] text-ink-muted">{v.actualDate}</span>
                      </div>
                      <Badge tone={v.pointsEarned === 2 ? 'bull' : v.pointsEarned === 1 ? 'accent' : 'bear'} className="shrink-0">
                        +{v.pointsEarned}/2 {v.directionHit ? '· Dir ✓' : ''}{v.bandHit ? ' · Band ✓' : ''}
                      </Badge>
                    </div>
                    <div className="ds-num mt-2 flex items-center gap-4 text-[12px] text-ink-secondary">
                      <span>
                        Predicted <span className="text-ink">{p.predictedPct >= 0 ? '+' : ''}{p.predictedPct}%</span>
                      </span>
                      <span>
                        Actual{' '}
                        <span className={v.actualClosePct >= 0 ? 'text-bull' : 'text-bear'}>
                          {v.actualClosePct >= 0 ? '+' : ''}{v.actualClosePct}%
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop 5-column table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[rgba(24,17,16,0.06)] text-[11px] uppercase tracking-[0.04em] text-ink-muted">
                  <th className="py-2 pr-3 font-normal">Stock</th>
                  <th className="py-2 px-2 font-normal">Date</th>
                  <th className="py-2 px-2 font-normal text-right">Predicted</th>
                  <th className="py-2 px-2 font-normal text-right">Actual Close</th>
                  <th className="py-2 pl-3 font-normal text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(24,17,16,0.05)]">
                {history.map((p) => {
                  const v = p.verification || {};
                  return (
                    <tr key={`${p.symbol}-${p.baseDate}`}>
                      <td className="py-2.5 pr-3 text-ink">{p.symbol}</td>
                      <td className="ds-num py-2.5 px-2 text-ink-secondary">{v.actualDate}</td>
                      <td className="ds-num py-2.5 px-2 text-right text-ink">
                        {p.predictedPct >= 0 ? '+' : ''}{p.predictedPct}%
                      </td>
                      <td className={`ds-num py-2.5 px-2 text-right ${v.actualClosePct >= 0 ? 'text-bull' : 'text-bear'}`}>
                        {v.actualClosePct >= 0 ? '+' : ''}{v.actualClosePct}%
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <Badge tone={v.pointsEarned === 2 ? 'bull' : v.pointsEarned === 1 ? 'accent' : 'bear'}>
                          +{v.pointsEarned}/2 {v.directionHit ? '· Dir ✓' : ''}{v.bandHit ? ' · Band ✓' : ''}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
