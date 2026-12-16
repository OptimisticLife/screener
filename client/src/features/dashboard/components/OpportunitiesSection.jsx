import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { StockLogo } from './StockLogo.jsx';
import { selectOpportunities } from '../utils/intelligence.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const STATUS_BADGE = {
  'READY TO ENTER': { label: 'READY TO ENTER', tone: 'bull' },
  'WAIT FOR ENTRY': { label: 'WAIT FOR ENTRY', tone: 'accent' },
  'AVOID FOR NOW': { label: 'AVOID FOR NOW', tone: 'bear' }
};

export function OpportunitiesSection({ stocks = [], onSelectStock }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedSym, setExpandedSym] = useState(null);

  const allCandidates = useMemo(() => selectOpportunities(stocks), [stocks]);
  const readyCount = allCandidates.filter((c) => c.status === 'READY TO ENTER').length;
  const waitCount = allCandidates.filter((c) => c.status === 'WAIT FOR ENTRY').length;

  const candidates = useMemo(() => {
    if (statusFilter === 'ALL') return allCandidates;
    return allCandidates.filter((c) => c.status === statusFilter);
  }, [allCandidates, statusFilter]);

  return (
    <Card className="h-full flex flex-col overflow-hidden">
      <CardHeader className="flex-col gap-3.5 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div className="flex w-full items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <CardTitle>Opportunities</CardTitle>
            <p className="mt-1 text-[13px] leading-snug font-normal text-ink-secondary">
              Entry quality first · Support pullbacks, confirmed breakouts &amp; R:R
            </p>
          </div>
          <Badge tone={readyCount > 0 ? 'bull' : 'accent'} className="shrink-0">
            {readyCount > 0 ? `${readyCount} Ready Now` : 'Wait for Pullbacks'}
          </Badge>
        </div>

        <div className="flex w-full overflow-x-auto gap-1.5 pb-0.5">
          {[
            { id: 'ALL', label: `All (${allCandidates.length})` },
            { id: 'READY TO ENTER', label: `Ready (${readyCount})` },
            { id: 'WAIT FOR ENTRY', label: `Wait (${waitCount})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-accent text-white'
                  : 'bg-subtle/70 text-ink-secondary hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="pt-2 pb-4 flex-1 flex flex-col min-h-0">
        {candidates.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center">
            <p className="text-[15px] font-normal text-ink">
              {statusFilter === 'READY TO ENTER'
                ? 'No stocks currently offer a clean READY TO ENTER setup'
                : 'No qualifying opportunities right now'}
            </p>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Switch to &ldquo;Wait&rdquo; to track strong stocks awaiting a pullback or retest.
            </p>
          </div>
        ) : (
          <>
            <div className="relative flex-1 min-h-[340px]">
              <div className="thin-scrollbar max-h-[360px] sm:max-h-none sm:absolute sm:inset-0 overflow-y-auto divide-y divide-[rgba(24,17,16,0.06)] pr-1.5 pb-6">
                {candidates.map(({
                  stock,
                  status,
                  entryStrategy,
                  entryQualityScore,
                  riskReward,
                  targetPct,
                  estimatedDaysRange,
                  entryAnalysis
                }) => {
                  const price = stock.price ?? stock.indicators?.latestClose ?? 0;
                  const badgeCfg = STATUS_BADGE[status] || STATUS_BADGE['WAIT FOR ENTRY'];
                  const isExpanded = expandedSym === stock.symbol;
                  const daysClean = String(estimatedDaysRange || '5 - 12 Days')
                    .replace(/\s*Days?/i, 'd')
                    .replace(/\s*-\s*/g, '–');

                  return (
                    <div key={stock.symbol} className="py-3.5">
                      {/* Mobile 2-line layout */}
                      <div className="sm:hidden">
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onSelectStock(stock)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer group"
                          >
                            <StockLogo symbol={stock.symbol} />
                            <div className="min-w-0 flex-1">
                              <div className="text-[14.5px] font-normal text-ink group-hover:text-accent transition-colors leading-tight">
                                {stock.symbol}
                              </div>
                              <div className="mt-0.5 truncate text-[12px] font-light text-ink-secondary">
                                {stock.name || entryAnalysis?.whyEnterOrWait}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <span className="ds-num text-[14px] font-normal text-ink">
                                ₹{fmtPrice(price)}
                              </span>
                              <span className="ds-num rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] text-ink">
                                EQ {entryQualityScore.toFixed(1)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedSym(isExpanded ? null : stock.symbol)}
                              aria-label="Toggle entry plan details"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-subtle/60 hover:text-ink cursor-pointer"
                            >
                              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-3 pl-[44px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Badge tone={badgeCfg.tone} className="shrink-0">{badgeCfg.label}</Badge>
                            {entryAnalysis?.isOverextended && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10.5px] text-warn shrink-0"
                                title={entryAnalysis.overextensionFlags?.join(', ')}
                              >
                                <AlertTriangle className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                          <span className="ds-num text-[12px] text-bull shrink-0">
                            +{fmt(targetPct, 1)}% ({daysClean})
                          </span>
                        </div>
                      </div>

                      {/* Desktop horizontal layout */}
                      <div className="hidden sm:flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectStock(stock)}
                          className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer group"
                        >
                          <StockLogo symbol={stock.symbol} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[14.5px] font-normal text-ink group-hover:text-accent transition-colors leading-tight">
                                {stock.symbol}
                              </span>
                              <Badge tone={badgeCfg.tone}>{badgeCfg.label}</Badge>
                              <span className="inline-block rounded-full bg-subtle/80 px-2 py-0.5 text-[10.5px] text-ink-secondary">
                                {entryStrategy}
                              </span>
                              {entryAnalysis?.isOverextended && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[10.5px] text-warn"
                                  title={entryAnalysis.overextensionFlags?.join(', ')}
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  <span className="hidden md:inline">Extended</span>
                                </span>
                              )}
                            </div>
                            <div className="mt-1 truncate text-[12px] font-light text-ink-secondary">
                              {stock.name || entryAnalysis?.whyEnterOrWait}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="ds-num text-[14.5px] font-normal text-ink">
                                ₹{fmtPrice(price)}
                              </span>
                              <span className="ds-num rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] text-ink">
                                EQ {entryQualityScore.toFixed(1)}
                              </span>
                            </div>
                            <div className="ds-num mt-1 text-[11.5px] text-bull">
                              +{fmt(targetPct, 1)}% ({daysClean})
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setExpandedSym(isExpanded ? null : stock.symbol)}
                            aria-label="Toggle entry plan details"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-subtle/60 hover:text-ink cursor-pointer"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {isExpanded && entryAnalysis && (
                        <div className="mt-2.5 rounded-xl bg-[#f6f3ee] p-3 text-[12px] space-y-2 border border-[rgba(24,17,16,0.06)]">
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 ds-num">
                            <div>
                              <span className="text-ink-muted">Entry Zone:</span>{' '}
                              <span className="text-ink">{entryAnalysis.idealEntryZone}</span>
                            </div>
                            <div>
                              <span className="text-ink-muted">Stop Loss:</span>{' '}
                              <span className="text-bear">₹{fmtPrice(entryAnalysis.stopLoss)} (-{entryAnalysis.riskPct}%)</span>
                            </div>
                            <div>
                              <span className="text-ink-muted">T1 / T2:</span>{' '}
                              <span className="text-bull">₹{fmtPrice(entryAnalysis.target1)} / ₹{fmtPrice(entryAnalysis.target2)}</span>
                            </div>
                            <div>
                              <span className="text-ink-muted">Sup / Res:</span>{' '}
                              <span className="text-ink">₹{fmtPrice(entryAnalysis.nearestSupport)} / ₹{fmtPrice(entryAnalysis.nearestResistance)}</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-secondary border-t border-[rgba(24,17,16,0.06)] pt-2">
                            <span>
                              {entryAnalysis.trendStrength} · {entryAnalysis.momentumState} · {entryAnalysis.volumeConfirmation}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectStock(stock)}
                              className="text-accent hover:underline cursor-pointer"
                            >
                              Full Analysis →
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-surface via-surface/80 to-transparent"
              />
            </div>

            <div className="ds-num pt-2.5 text-[12px] font-light text-ink-muted shrink-0">
              {candidates.length} candidates · Ranked by entry quality &amp; R:R
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
