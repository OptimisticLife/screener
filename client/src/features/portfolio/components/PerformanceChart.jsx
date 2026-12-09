import React, { useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const RANGES = [
  { id: '1W', days: 7 },
  { id: '1M', days: 22 },
  { id: '3M', days: 65 },
  { id: '6M', days: 130 },
  { id: '1Y', days: 252 },
  { id: 'ALL', days: 9999 }
];

export function PerformanceChart({ historySeries = [], summary = {}, globalContext = {} }) {
  const [range, setRange] = useState('3M');

  const chartData = useMemo(() => {
    if (!Array.isArray(historySeries) || historySeries.length === 0) return [];
    const cfg = RANGES.find((r) => r.id === range) || RANGES[2];
    return cfg.days >= historySeries.length ? historySeries : historySeries.slice(-cfg.days);
  }, [historySeries, range]);

  const startVal = chartData[0]?.value || summary.totalCurrent || 0;
  const endVal = chartData[chartData.length - 1]?.value || summary.totalCurrent || 0;
  const periodPct = startVal > 0 ? +(((endVal - startVal) / startVal) * 100).toFixed(2) : 0;
  const nifty = globalContext?.byId?.NIFTY50;

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-normal text-ink">Portfolio Performance</h2>
          <div className="ds-num mt-1 flex flex-wrap items-center gap-4 text-[12.5px]">
            <span className={periodPct >= 0 ? 'text-bull' : 'text-bear'}>
              {range}: {periodPct >= 0 ? '+' : ''}{fmt(periodPct, 2)}%
            </span>
            <span className={(summary.totalPnlPct || 0) >= 0 ? 'text-bull' : 'text-bear'}>
              Total Return: {(summary.totalPnlPct || 0) >= 0 ? '+' : ''}{fmt(summary.totalPnlPct || 0, 2)}%
            </span>
            {nifty?.available && (
              <span className="text-[#858585]">
                Nifty 50 Today: {nifty.changePct >= 0 ? '+' : ''}{fmt(nifty.changePct, 2)}%
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-[#F7F5F0] p-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-full px-2.5 py-1 text-[11.5px] transition-colors cursor-pointer ${
                range === r.id ? 'bg-surface text-ink shadow-xs' : 'text-[#858585] hover:text-ink'
              }`}
            >
              {r.id}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[220px] w-full">
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="perfAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={periodPct >= 0 ? '#438568' : '#985B43'} stopOpacity={0.22} />
                  <stop offset="95%" stopColor={periodPct >= 0 ? '#438568' : '#985B43'} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" hide />
              <YAxis domain={['auto', 'auto']} hide />
              <Tooltip
                formatter={(v) => [`₹${fmtPrice(v)}`, 'Portfolio Value']}
                labelFormatter={(l) => `Date: ${l}`}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #ECEAE5',
                  borderRadius: '10px',
                  fontSize: '12px'
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke={periodPct >= 0 ? '#438568' : '#985B43'}
                strokeWidth={2}
                fill="url(#perfAreaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] text-[#858585]">
            Sync holdings to load historical performance series.
          </div>
        )}
      </div>
    </div>
  );
}
