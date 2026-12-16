import React, { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt } from '../../../utils/formatters.js';

function fmtCrore(val) {
  if (val == null || isNaN(val)) return '—';
  const cr = val / 1e7;
  return `₹${Math.round(cr).toLocaleString('en-IN')} Cr`;
}

export function FinancialResults({ financials, loading = false }) {
  const [mode, setMode] = useState('quarterly');
  const rows = (mode === 'quarterly' ? financials?.quarterly : financials?.annual) || [];

  const chartData = rows.map((r) => ({
    period: r.period ? r.period.slice(0, 7) : '',
    revenueCr: r.revenue != null ? Math.round(r.revenue / 1e7) : 0,
    profitCr: r.netProfit != null ? Math.round(r.netProfit / 1e7) : 0
  }));

  return (
    <Card className="h-full">
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Financial Results</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Revenue, operating profit, and net profit
          </p>
        </div>

        <Tabs value={mode} onValueChange={setMode}>
          <TabsList className="p-0.5">
            <TabsTrigger value="quarterly" className="px-3 py-1 text-[11px]">Quarterly</TabsTrigger>
            <TabsTrigger value="annual" className="px-3 py-1 text-[11px]">Annual</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="pt-5 space-y-5">
        {loading && rows.length === 0 ? (
          <Skeleton height={220} />
        ) : rows.length === 0 ? (
          <div className="rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            {mode === 'quarterly' ? 'Quarterly' : 'Annual'} financial statements not yet reported for this symbol.
          </div>
        ) : (
          <>
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 4, left: 0, bottom: 4 }}>
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 11, fill: '#9a8e86' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid rgba(24,17,16,0.08)',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                    formatter={(val, name) => [
                      `₹${Number(val).toLocaleString('en-IN')} Cr`,
                      name === 'revenueCr' ? 'Revenue' : 'Net Profit'
                    ]}
                  />
                  <Bar dataKey="revenueCr" fill="#ede7de" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="profitCr" fill="#8f4a32" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Mobile 2-line list */}
            <div className="divide-y divide-[rgba(24,17,16,0.05)] sm:hidden">
              {rows.map((r) => (
                <div key={r.period} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="ds-num text-[13.5px] text-ink">{r.period}</span>
                    <span className="ds-num text-[12px] text-ink-secondary">
                      OPM <span className="text-ink">{r.operatingMargin != null ? `${fmt(r.operatingMargin, 1)}%` : '—'}</span>
                    </span>
                  </div>
                  <div className="ds-num mt-2 grid grid-cols-3 gap-3 text-[12px]">
                    <div>
                      <div className="text-ink-muted">Revenue</div>
                      <div className="mt-0.5 text-ink">{fmtCrore(r.revenue)}</div>
                    </div>
                    <div>
                      <div className="text-ink-muted">Op. Profit</div>
                      <div className="mt-0.5 text-ink">{fmtCrore(r.operatingProfit)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-ink-muted">Net Profit</div>
                      <div className="mt-0.5 text-ink">{fmtCrore(r.netProfit)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop 5-column table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[rgba(24,17,16,0.06)] text-[11px] uppercase tracking-wider text-ink-muted">
                    <th className="py-2 pr-3 font-normal">Period</th>
                    <th className="py-2 px-3 text-right font-normal">Revenue</th>
                    <th className="py-2 px-3 text-right font-normal">Op. Profit</th>
                    <th className="py-2 px-3 text-right font-normal">Net Profit</th>
                    <th className="py-2 pl-3 text-right font-normal">OPM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(24,17,16,0.05)]">
                  {rows.map((r) => (
                    <tr key={r.period}>
                      <td className="ds-num py-2.5 pr-3 text-ink-secondary">{r.period}</td>
                      <td className="ds-num py-2.5 px-3 text-right text-ink">{fmtCrore(r.revenue)}</td>
                      <td className="ds-num py-2.5 px-3 text-right text-ink">{fmtCrore(r.operatingProfit)}</td>
                      <td className="ds-num py-2.5 px-3 text-right text-ink">{fmtCrore(r.netProfit)}</td>
                      <td className="ds-num py-2.5 pl-3 text-right text-ink-secondary">
                        {r.operatingMargin != null ? `${fmt(r.operatingMargin, 1)}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
