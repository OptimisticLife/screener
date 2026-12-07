import React, { useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent } from '../../../components/ui/card.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const RANGES = [
  { id: '1W', days: 7 },
  { id: '1M', days: 22 },
  { id: '3M', days: 65 },
  { id: '6M', days: 130 },
  { id: '1Y', days: 252 },
  { id: 'ALL', days: 9999 }
];

export function PortfolioSummaryHeader({
  summary = {},
  historySeries = [],
  risk = {},
  editingCash,
  cashInput,
  setCashInput,
  setEditingCash,
  onSaveCash
}) {
  const [range, setRange] = useState('3M');

  const chartData = useMemo(() => {
    if (!Array.isArray(historySeries) || historySeries.length === 0) return [];
    const cfg = RANGES.find((r) => r.id === range) || RANGES[2];
    return cfg.days >= historySeries.length ? historySeries : historySeries.slice(-cfg.days);
  }, [historySeries, range]);

  const totalPnlPos = (summary.totalPnlRs || 0) >= 0;
  const dayPnlPos = (summary.dayPnlRs || 0) >= 0;
  const rangeStartVal = chartData[0]?.value || summary.totalCurrent || 0;
  const rangeEndVal = chartData[chartData.length - 1]?.value || summary.totalCurrent || 0;
  const rangeDeltaPct = rangeStartVal > 0 ? +(((rangeEndVal - rangeStartVal) / rangeStartVal) * 100).toFixed(2) : 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: 7 Core Metrics + Allocation Bar */}
      <Card className="lg:col-span-7">
        <CardContent className="pt-5 space-y-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Current Value</div>
              <div className="ds-num mt-1 text-[19px] sm:text-[22px] font-light text-ink">
                ₹{fmtPrice(summary.totalCurrent || 0)}
              </div>
              <div className="ds-num text-[11.5px] text-ink-secondary">{summary.count || 0} holdings</div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Total Invested</div>
              <div className="ds-num mt-1 text-[19px] sm:text-[22px] font-light text-ink">
                ₹{fmtPrice(summary.totalInvested || 0)}
              </div>
              <div className="text-[11.5px] text-ink-muted">Cost basis</div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Overall P&amp;L</div>
              <div className={`ds-num mt-1 text-[18px] font-normal ${totalPnlPos ? 'text-bull' : 'text-bear'}`}>
                {totalPnlPos ? '+' : '-'}₹{fmtPrice(Math.abs(summary.totalPnlRs || 0))}
              </div>
              <div className={`ds-num text-[12px] ${totalPnlPos ? 'text-bull' : 'text-bear'}`}>
                {totalPnlPos ? '+' : ''}{fmt(summary.totalPnlPct || 0, 2)}%
              </div>
            </div>

            <div>
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Today&apos;s Change</div>
              <div className={`ds-num mt-1 text-[18px] font-normal ${dayPnlPos ? 'text-bull' : 'text-bear'}`}>
                {dayPnlPos ? '+' : '-'}₹{fmtPrice(Math.abs(summary.dayPnlRs || 0))}
              </div>
              <div className={`ds-num text-[12px] ${dayPnlPos ? 'text-bull' : 'text-bear'}`}>
                {dayPnlPos ? '+' : ''}{fmt(summary.dayPnlPct || 0, 2)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[rgba(24,17,16,0.06)] pt-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.05em] text-ink-muted">
                <span>Available Cash Balance</span>
                {!editingCash && (
                  <button
                    type="button"
                    onClick={() => setEditingCash(true)}
                    className="normal-case text-accent hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                )}
              </div>
              {editingCash ? (
                <form onSubmit={onSaveCash} className="mt-1.5 flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    className="ds-num h-8 w-28 rounded-lg border border-accent/40 bg-[#f6f3ee] px-2.5 text-[13px] text-ink focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-accent px-2.5 py-1 text-[11.5px] text-white cursor-pointer"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <div className="ds-num mt-1 text-[20px] font-light text-accent">
                  ₹{fmtPrice(summary.cashBalance ?? 65000)}
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.05em] text-ink-muted">
                <span>Capital Allocation</span>
                <span className="ds-num normal-case text-ink-secondary">
                  Equity {risk.equityPct ?? 70}% · Cash {risk.cashPct ?? 30}%
                </span>
              </div>
              <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div className="bg-accent" style={{ width: `${risk.equityPct ?? 70}%` }} />
                <div className="bg-bull/65" style={{ width: `${risk.cashPct ?? 30}%` }} />
              </div>
              <div className="mt-1.5 text-[11.5px] text-ink-muted">
                {risk.stockExposure?.slice(0, 3).map((s) => `${s.symbol} ${s.weightPct}%`).join(' · ') || 'Diversified'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Right: Portfolio Performance Chart (1W..ALL) */}
      <Card className="lg:col-span-5">
        <CardContent className="pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] uppercase tracking-[0.05em] text-ink-muted">Portfolio Curve ({range})</div>
              <div className={`ds-num text-[14px] ${rangeDeltaPct >= 0 ? 'text-bull' : 'text-bear'}`}>
                {rangeDeltaPct >= 0 ? '+' : ''}{rangeDeltaPct}% over period
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-subtle/70 p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  className={`rounded-full px-2 py-0.5 text-[11px] transition-colors cursor-pointer ${
                    range === r.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {r.id}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[148px] w-full">
            {chartData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="portCurveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={rangeDeltaPct >= 0 ? '#2e7d5b' : '#8f4a32'} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={rangeDeltaPct >= 0 ? '#2e7d5b' : '#8f4a32'} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" hide />
                  <YAxis domain={['auto', 'auto']} hide />
                  <Tooltip
                    formatter={(v) => [`₹${fmtPrice(v)}`, 'Value']}
                    labelFormatter={(l) => `Date: ${l}`}
                    contentStyle={{
                      backgroundColor: '#faf6f0',
                      border: '1px solid rgba(24,17,16,0.1)',
                      borderRadius: '10px',
                      fontSize: '12px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={rangeDeltaPct >= 0 ? '#2e7d5b' : '#8f4a32'}
                    strokeWidth={1.8}
                    fill="url(#portCurveGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-[12px] text-ink-muted">
                Sync holdings to build historical curve
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
