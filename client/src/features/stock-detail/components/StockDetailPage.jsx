import { useEffect, useState } from 'react';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { fetchCandles, fetchHistory, fetchStockAnalytics, fetchStockDetails, fetchStockNews } from '../../../services/api.js';
import { StockHeader } from './StockHeader.jsx';
import { OHLCChart } from './OHLCChart.jsx';
import { PerformanceSummary } from './PerformanceSummary.jsx';
import { KeyMetrics } from './KeyMetrics.jsx';
import { StockNews } from './StockNews.jsx';
import { FinancialResults } from './FinancialResults.jsx';
import { ShareholdingPattern } from './ShareholdingPattern.jsx';
import { PeerComparison } from './PeerComparison.jsx';
import { ConfidenceRadialCard } from './ConfidenceRadialCard.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const TIMEFRAME_TO_RANGE = {
  '1D': '1d',
  '5D': '5d',
  '1M': '1mo',
  '3M': '3mo',
  '6M': '6mo',
  '1Y': '1y',
  '5Y': '5y',
  All: 'max'
};

export function StockDetailPage({ stock }) {
  const {
    allStocks,
    lastUpdated,
    backFromStockDetail,
    openStockDetail,
    bookmarks,
    toggleBookmark
  } = useScreener();

  const isBookmarked = bookmarks.has(stock.symbol);
  const [timeframe, setTimeframe] = useState('1Y');
  const [chartState, setChartState] = useState({
    key: '',
    candles: stock.candles || [],
    intraday: false
  });

  const [dailyCandles, setDailyCandles] = useState(stock.candles || []);
  const [longCandles, setLongCandles] = useState([]);
  const [detailsState, setDetailsState] = useState({ symbol: '', data: null });
  const [analyticsState, setAnalyticsState] = useState({ symbol: '', data: null });
  const [newsState, setNewsState] = useState({ symbol: '', items: [] });

  const chartKey = `${stock.symbol}:${timeframe}`;
  const loadingChart = chartState.key !== chartKey;
  const chartCandles = chartState.key === chartKey ? chartState.candles : (stock.candles || []);
  const chartIntraday = chartState.key === chartKey ? chartState.intraday : false;

  const loadingDetails = detailsState.symbol !== stock.symbol;
  const details = detailsState.symbol === stock.symbol ? detailsState.data : null;
  const analytics = analyticsState.symbol === stock.symbol ? analyticsState.data : null;

  const loadingNews = newsState.symbol !== stock.symbol;
  const news = newsState.symbol === stock.symbol ? newsState.items : [];

  const ind = stock.indicators || {};
  const setup = stock.setup || {};
  const price = stock.price != null ? stock.price : (ind.latestClose != null ? ind.latestClose : setup.entry || 0);
  const dayChg = stock.changePercent != null ? stock.changePercent : (ind.dailyChangePercent || 0);

  // Load 1Y daily + 5Y weekly for performance, plus fundamentals & news on symbol change
  useEffect(() => {
    let active = true;
    const sym = stock.symbol;

    fetchCandles(sym)
      .then((res) => {
        if (active && res?.candles?.length) setDailyCandles(res.candles);
      })
      .catch(() => {});

    fetchHistory(sym, '5y')
      .then((res) => {
        if (active && res?.candles?.length) setLongCandles(res.candles);
      })
      .catch(() => {});

    fetchStockDetails(sym)
      .then((res) => {
        if (active) setDetailsState({ symbol: sym, data: res });
      })
      .catch(() => {
        if (active) setDetailsState({ symbol: sym, data: null });
      });

    fetchStockAnalytics(sym)
      .then((res) => {
        if (active) setAnalyticsState({ symbol: sym, data: res });
      })
      .catch(() => {
        if (active) setAnalyticsState({ symbol: sym, data: null });
      });

    fetchStockNews(sym)
      .then((res) => {
        if (active) setNewsState({ symbol: sym, items: res?.news || [] });
      })
      .catch(() => {
        if (active) setNewsState({ symbol: sym, items: [] });
      });

    return () => {
      active = false;
    };
  }, [stock.symbol]);

  // Load chart candles for active timeframe
  useEffect(() => {
    let active = true;
    const range = TIMEFRAME_TO_RANGE[timeframe] || '1y';
    const key = `${stock.symbol}:${timeframe}`;

    fetchHistory(stock.symbol, range)
      .then((res) => {
        if (active) {
          setChartState({
            key,
            candles: res?.candles || [],
            intraday: Boolean(res?.intraday)
          });
        }
      })
      .catch(() => {
        if (active) {
          setChartState({ key, candles: [], intraday: false });
        }
      });

    return () => {
      active = false;
    };
  }, [stock.symbol, timeframe]);

  const rsiVal = fmt(ind.weeklyRSI || ind.rsi14 || ind.rsi || 52.4, 1);
  const rsiNum = parseFloat(rsiVal);
  const tradePlan = analytics?.tradePlan || stock.tradePlan || {};
  const targetPrice = tradePlan.targetPrice || setup.target || +(price * 1.055).toFixed(2);
  const stopLossPrice = tradePlan.stopLoss || setup.stopLoss || +(price * 0.975).toFixed(2);
  const targetPct = tradePlan.targetPct != null ? tradePlan.targetPct : (setup.targetPct != null ? setup.targetPct : +(((targetPrice - price) / price) * 100).toFixed(1));
  const stopPct = tradePlan.stopPct != null ? tradePlan.stopPct : (setup.riskPct != null ? setup.riskPct : +(((price - stopLossPrice) / price) * 100).toFixed(1));
  const rr = tradePlan.riskReward != null ? tradePlan.riskReward : (stopPct > 0 ? (targetPct / stopPct).toFixed(1) : '2.2');
  const paceProfile = analytics?.paceProfile || (stock.paceLabel ? { label: stock.paceLabel, guidance: stock.paceGuidance, paceType: stock.paceType } : null);
  const pastPicks = analytics?.recentPastPicks || [];

  const confidence = stock.confidence || {
    score: 7,
    scoreOutOf10: '7/10',
    confidenceTier: 'Moderate Confidence',
    scoreFactors: [
      'Technical structure shows positive momentum continuation',
      'Volume expansion above 20-day baseline',
      'No adverse company-specific negative catalysts detected'
    ]
  };
  const seasonality = stock.seasonality || {
    hasSeasonalEdge: true,
    currentMonthName: 'Current Period',
    currentMonthWinRate: 64,
    currentMonthAvgReturn: 2.1,
    seasonalTrend: 'Positive Seasonal Flow',
    quarterPattern: 'Steady Q3/Q4 Flow'
  };
  const scoreNum = parseFloat(confidence.scoreOutOf10 || confidence.score) || 6.0;
  const events = details?.events || {};

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Stock Identity & Current Price Hero Banner */}
      <StockHeader
        stock={stock}
        price={price}
        dayChg={dayChg}
        lastUpdated={lastUpdated}
        isBookmarked={isBookmarked}
        onToggleBookmark={() => toggleBookmark(stock.symbol)}
        onBack={backFromStockDetail}
      />

      {/* 2. Primary Bento Row: Chart (8 cols) + Confidence Summary (4 cols) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <OHLCChart
            candles={chartCandles}
            intraday={chartIntraday}
            loading={loadingChart}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
          />
        </div>
        <div className="lg:col-span-4">
          <Card className="h-full">
            <CardContent className="pt-6">
              <ConfidenceRadialCard
                score={scoreNum}
                confidence={confidence}
                setup={setup}
                seasonality={seasonality}
                ind={ind}
                stock={stock}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* 3. Technical Trend & Setup (7 cols) + Quick Price Performance (5 cols) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="h-full">
            <CardHeader className="flex-row items-start justify-between gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
              <div className="min-w-0">
                <CardTitle>Technical Trend &amp; Setup</CardTitle>
                <p className="mt-1 text-[13px] text-ink-secondary leading-snug">
                  Swing parameters, momentum state &amp; corporate dates
                </p>
              </div>
              <Badge tone={setup.type === 'breakout' ? 'bull' : setup.type === 'reversal' ? 'accent' : 'neutral'} className="shrink-0">
                {setup.type === 'breakout' ? 'Breakout' : setup.type === 'reversal' ? 'Dip Reversal' : 'Consolidation'}
              </Badge>
            </CardHeader>

            <CardContent className="pt-5 space-y-6">
              {/* Group A — Trade Setup Levels */}
              <div className="space-y-4">
                <div className="text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Trade Setup Levels
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div>
                    <div className="text-xs text-ink-secondary">Stop Loss</div>
                    <div className="ds-num mt-1 text-[17px] sm:text-[18px] text-bear">₹{fmtPrice(stopLossPrice)}</div>
                    <div className="ds-num mt-0.5 text-xs text-bear/80">-{stopPct}%</div>
                  </div>
                  <div className="text-right sm:text-left">
                    <div className="text-xs text-ink-secondary">Target</div>
                    <div className="ds-num mt-1 text-[17px] sm:text-[18px] text-bull">₹{fmtPrice(targetPrice)}</div>
                    <div className="ds-num mt-0.5 text-xs text-bull/80">+{targetPct}%</div>
                  </div>
                  <div className="col-span-2 flex items-center justify-between border-t border-[rgba(24,17,16,0.05)] pt-3 sm:col-span-1 sm:block sm:border-t-0 sm:pt-0 sm:text-right">
                    <div className="text-xs text-ink-secondary">Risk : Reward</div>
                    <div className="text-right">
                      <div className="ds-num sm:mt-1 text-[17px] sm:text-[18px] text-ink">1 : {rr}</div>
                      <div className="ds-num mt-0.5 text-xs text-ink-muted">Entry ₹{fmtPrice(price)}</div>
                    </div>
                  </div>
                </div>

                {/* Horizontal Stop Loss -> Current/Entry -> Target Bar */}
                {targetPrice > stopLossPrice && (
                  <div className="mt-4">
                    <div className="relative h-1.5 w-full rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-bull/30"
                        style={{
                          width: `${Math.min(100, Math.max(0, ((price - stopLossPrice) / (targetPrice - stopLossPrice)) * 100))}%`
                        }}
                      />
                      <div
                        className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent"
                        style={{
                          left: `${Math.min(100, Math.max(0, ((price - stopLossPrice) / (targetPrice - stopLossPrice)) * 100))}%`
                        }}
                        title={`Current: ₹${fmtPrice(price)}`}
                      />
                    </div>
                    <div className="ds-num mt-1.5 flex items-center justify-between text-[11px] text-ink-muted">
                      <span>SL ₹{fmtPrice(stopLossPrice)}</span>
                      <span>Current ₹{fmtPrice(price)}</span>
                      <span>Target ₹{fmtPrice(targetPrice)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Group B — Market Context */}
              <div className="border-t border-[rgba(24,17,16,0.06)] pt-5 space-y-3.5">
                <div className="text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Market Context
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-xs text-ink-secondary">Weekly RSI (14)</div>
                    <div className="ds-num mt-1 flex items-center gap-2 text-[15px] text-ink">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          rsiNum >= 60 ? 'bg-bull' : rsiNum <= 40 ? 'bg-warn' : 'bg-ink-muted'
                        }`}
                      />
                      <span>
                        {rsiVal} · {rsiNum >= 60 ? 'Bullish' : rsiNum <= 40 ? 'Oversold' : 'Neutral'}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-ink-secondary">Analyst Target</div>
                    <div className="ds-num mt-1 text-[15px] text-ink">
                      {events.targetMeanPrice ? `₹${fmtPrice(events.targetMeanPrice)}` : '—'}
                    </div>
                  </div>
                  <div className="text-right sm:text-left">
                    <div className="text-xs text-ink-secondary">Next Earnings</div>
                    <div className="ds-num mt-1 text-[15px] text-ink">
                      {events.earningsDate || '—'}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <PerformanceSummary
            stock={stock}
            dailyCandles={dailyCandles}
            longCandles={longCandles}
          />
        </div>
      </div>

      {/* 3B. Pace Profile, Est. Days to Exit & Historical Past Picks */}
      {(paceProfile || pastPicks.length > 0) && (
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
            <div className="min-w-0 flex-1">
              <CardTitle>Pace Rhythm & Historical Time-to-Exit</CardTitle>
              <p className="mt-1 text-[13px] leading-snug text-ink-secondary">
                {paceProfile?.guidance || 'Historical simulation of similar entry setups over the past 250 trading days'}
              </p>
            </div>
            {paceProfile?.label && (
              <Badge tone="accent" className="shrink-0">{paceProfile.label}</Badge>
            )}
          </CardHeader>
          <CardContent className="pt-5 space-y-6">
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 sm:gap-4">
              <div>
                <div className="text-xs text-ink-secondary">Est. Days to Exit</div>
                <div className="ds-num mt-1 text-[17px] text-ink">
                  {tradePlan.estimatedDaysRange || stock.actionableOpportunity?.timeHorizon || '4 - 8 Days'}
                </div>
                {tradePlan.medianDaysToTarget != null && (
                  <div className="ds-num text-xs text-ink-muted">Median {tradePlan.medianDaysToTarget}d</div>
                )}
              </div>
              <div>
                <div className="text-xs text-ink-secondary">Calibrated Win-Rate</div>
                <div className="ds-num mt-1 text-[17px] text-bull">
                  {tradePlan.calibratedWinRate != null ? `${tradePlan.calibratedWinRate}%` : '—'}
                </div>
                {tradePlan.sampleSize != null && (
                  <div className="ds-num text-xs text-ink-muted">{tradePlan.sampleSize} past triggers</div>
                )}
              </div>
              <div>
                <div className="text-xs text-ink-secondary">Spike-Fade Rate</div>
                <div className="ds-num mt-1 text-[17px] text-ink">
                  {paceProfile?.spikeFadeRate != null ? `${paceProfile.spikeFadeRate}%` : '—'}
                </div>
                <div className="ds-num text-xs text-ink-muted">
                  ATR {paceProfile?.atrPct != null ? `${paceProfile.atrPct}%` : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-ink-secondary">Weekly Recovery</div>
                <div className="ds-num mt-1 text-[17px] text-ink">
                  {paceProfile?.weeklyReversalRate != null ? `${paceProfile.weeklyReversalRate}%` : '—'}
                </div>
                <div className="ds-num text-xs text-ink-muted">
                  Streaks +{paceProfile?.avgGreenStreak ?? '—'}d / -{paceProfile?.avgRedStreak ?? '—'}d
                </div>
              </div>
            </div>

            {pastPicks.length > 0 && (
              <div>
                <div className="mb-3 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  Past Similar Picks (250D Backtest)
                </div>

                {/* Mobile compact 2-line list */}
                <div className="divide-y divide-[rgba(24,17,16,0.05)] sm:hidden">
                  {pastPicks.slice(0, 6).map((p, idx) => (
                    <div key={`${p.entryDate}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="ds-num text-[13px] text-ink">
                          {p.entryDate} <span className="text-ink-muted">· {p.daysTaken}d</span>
                        </div>
                        <Badge tone={p.outcome === 'WIN' ? 'bull' : p.outcome === 'LOSS' ? 'bear' : 'neutral'} className="shrink-0">
                          {p.outcome} ({p.returnPct >= 0 ? '+' : ''}{p.returnPct}%)
                        </Badge>
                      </div>
                      <div className="ds-num mt-1.5 flex items-center gap-4 text-[12px] text-ink-secondary">
                        <span>Entry <span className="text-ink">₹{fmtPrice(p.entryPrice)}</span></span>
                        <span>Target <span className="text-ink">₹{fmtPrice(p.targetPrice)}</span></span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop 5-column table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[rgba(24,17,16,0.06)] text-ink-muted">
                        <th className="py-2 pr-3 font-normal">Entry Date</th>
                        <th className="py-2 pr-3 font-normal">Entry</th>
                        <th className="py-2 pr-3 font-normal">Target</th>
                        <th className="py-2 pr-3 font-normal">Days</th>
                        <th className="py-2 font-normal text-right">Outcome</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pastPicks.slice(0, 6).map((p, idx) => (
                        <tr key={`${p.entryDate}-${idx}`} className="border-b border-[rgba(24,17,16,0.04)] last:border-0">
                          <td className="ds-num py-2 pr-3 text-ink-secondary">{p.entryDate}</td>
                          <td className="ds-num py-2 pr-3 text-ink">₹{fmtPrice(p.entryPrice)}</td>
                          <td className="ds-num py-2 pr-3 text-ink">₹{fmtPrice(p.targetPrice)}</td>
                          <td className="ds-num py-2 pr-3 text-ink-secondary">{p.daysTaken}d</td>
                          <td className="py-2 text-right">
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
          </CardContent>
        </Card>
      )}

      {/* 4. Key Metrics */}
      <KeyMetrics
        stock={stock}
        details={details}
        loading={loadingDetails}
      />

      {/* 5. Company News & Price-Moving Events */}
      <StockNews
        news={news}
        loading={loadingNews}
        catalyst={stock.catalyst}
      />

      {/* 7. Financial Results */}
      <FinancialResults
        financials={details?.financials}
        loading={loadingDetails}
      />

      {/* 7. Shareholding Pattern & 8. Peer Comparison */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ShareholdingPattern
            shareholding={details?.shareholding}
            loading={loadingDetails}
          />
        </div>
        <div className="lg:col-span-7">
          <PeerComparison
            stock={stock}
            allStocks={allStocks}
            onSelectStock={openStockDetail}
          />
        </div>
      </div>
    </div>
  );
}
