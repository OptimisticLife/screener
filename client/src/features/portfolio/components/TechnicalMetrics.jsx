import React from 'react';
import { fmtPrice } from '../../../utils/formatters.js';

const na = (v, s = '') => (v != null && v !== '' ? `${v}${s}` : '—');

export function TechnicalMetrics({ holding }) {
  const snap = holding.technicalSnapshot || {};
  const cells = [
    ['RSI (14)', na(snap.rsi14)],
    ['MACD / Signal', `${na(snap.macdLine)} / ${na(snap.macdSignal)}`],
    ['EMA 20 / 50 / 200', `${na(snap.ema20)} / ${na(snap.ema50)} / ${na(snap.ema200)}`],
    ['SMA 50 / 200', `${na(snap.sma50)} / ${na(snap.sma200)}`],
    ['Bollinger Bands', `${na(snap.bbLower)} – ${na(snap.bbUpper)}`],
    ['Support / Resistance', `₹${snap.support20 ? fmtPrice(snap.support20) : '—'} / ₹${snap.resistance20 ? fmtPrice(snap.resistance20) : '—'}`],
    ['Volume Surge (20D)', na(snap.relVol, 'x')],
    ['Est. Horizon', `${holding.estimatedDaysRange} (${holding.calibratedWinRate}% win)`]
  ];

  return (
    <div className="rounded-2xl border border-[#ECEAE5] bg-surface p-5 space-y-3">
      <h3 className="text-[15px] font-normal text-ink">Technical Intelligence</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cells.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-[#F7F5F0] p-3">
            <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#858585]">{k}</div>
            <div className="ds-num mt-1 text-[13px] text-ink truncate">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
