import React, { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchIndexOverview } from '../../../services/api.js';
import { Card, CardContent, CardHeader } from '../../../components/ui/card.jsx';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';
import { PeriodSelector } from './PeriodSelector.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

const INDICES = [
  { id: 'NIFTY_500', label: 'NIFTY 500' },
  { id: 'NIFTY_200', label: 'NIFTY 200' },
  { id: 'NIFTY_100', label: 'NIFTY 100' },
  { id: 'NIFTY_50', label: 'NIFTY 50' }
];

export function MarketOverview({ selectedIndex, onSelectIndex }) {
  const [period, setPeriod] = useState('1D');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchIndexOverview(selectedIndex, period)
      .then((res) => {
        if (active) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setData(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedIndex, period]);

  const isPositive = (data?.change ?? 0) >= 0;
  const strokeColor = isPositive ? '#2e7d5b' : '#c44536';
  const indexLabel = INDICES.find((i) => i.id === selectedIndex)?.label || 'NIFTY 500';

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Tabs value={selectedIndex} onValueChange={onSelectIndex}>
            <TabsList className="flex-nowrap w-max">
              {INDICES.map((idx) => (
                <TabsTrigger
                  key={idx.id}
                  value={idx.id}
                  className="whitespace-nowrap px-2.5 py-1 text-[11px] sm:px-3.5 sm:py-1.5 sm:text-xs"
                >
                  {idx.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <PeriodSelector value={period} onChange={setPeriod} />
      </CardHeader>

      <CardContent className="pt-6 space-y-6">
        <div>
          <div className="text-[11px] font-normal uppercase tracking-[0.06em] text-ink-muted">
            {indexLabel} · {period}
          </div>
          {loading ? (
            <Skeleton width={240} height={54} style={{ marginTop: 8 }} />
          ) : data?.currentValue != null ? (
            <div className="mt-2 flex flex-wrap items-baseline gap-4">
              <span className="ds-type-index">
                {fmtPrice(data.currentValue)}
              </span>
              {data.change != null && (
                <span className={`ds-num text-[15px] font-normal ${isPositive ? 'text-bull' : 'text-bear'}`}>
                  {isPositive ? '+' : ''}
                  {fmt(data.change)} ({isPositive ? '+' : ''}
                  {fmt(data.changePercent)}%)
                </span>
              )}
            </div>
          ) : (
            <div className="mt-2 text-sm text-ink-secondary">
              Live index feed temporarily unavailable
            </div>
          )}
        </div>

        <div className="h-[250px] w-full sm:h-[260px]">
          {loading ? (
            <Skeleton height="100%" />
          ) : data?.points?.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                key={`${selectedIndex}-${period}`}
                data={data.points}
                margin={{ top: 8, right: 8, left: 0, bottom: 12 }}
              >
                <defs>
                  <linearGradient id={`indexAreaGrad-${selectedIndex}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity={0.12} />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(24,17,16,0.05)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="time"
                  tickFormatter={(val) => {
                    const s = String(val || '');
                    if (period === '5D' && s.includes(',')) return s.split(',')[0];
                    return s;
                  }}
                  tick={{ fontSize: 11, fill: '#9a8e86' }}
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                  minTickGap={48}
                />
                <YAxis
                  domain={
                    period === '1D' && data.previousClose != null
                      ? [
                          (dataMin) => Math.min(dataMin, data.previousClose),
                          (dataMax) => Math.max(dataMax, data.previousClose)
                        ]
                      : ['auto', 'auto']
                  }
                  hide
                />
                {period === '1D' && data.previousClose != null && (
                  <ReferenceLine
                    y={data.previousClose}
                    stroke="rgba(24,17,16,0.18)"
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid rgba(24,17,16,0.08)',
                    borderRadius: '12px',
                    boxShadow: '0 8px 24px rgba(24,17,16,0.08)',
                    fontSize: '12px',
                    padding: '8px 12px'
                  }}
                  formatter={(val) => [fmtPrice(val), indexLabel]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={strokeColor}
                  strokeWidth={1.75}
                  fill={`url(#indexAreaGrad-${selectedIndex})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl bg-subtle/50 text-xs text-ink-secondary">
              Index chart points unavailable for this interval
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
