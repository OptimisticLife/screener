import React from 'react';
import { fmt, fmtPrice, fmtMktCapCr } from '../../../utils/formatters.js';

export function TechnicalIndicatorsGrid({ stock }) {
  const ind = stock.indicators || {};
  const cmp = ind.latestClose || stock.price || 0;
  const w52H = ind.week52High || cmp * 1.2;
  const w52L = ind.week52Low || cmp * 0.8;
  const rsi = ind.rsi14 || 50;

  // 52W Range %
  const rangeSpan = w52H - w52L || 1;
  const currentPosPct = Math.max(0, Math.min(100, ((cmp - w52L) / rangeSpan) * 100));

  // RSI status
  let rsiClass = 'pill-blue';
  let rsiStatus = 'Neutral Momentum';
  if (rsi <= 35) {
    rsiClass = 'pill-green';
    rsiStatus = 'Oversold (Dip Bounce)';
  } else if (rsi >= 65) {
    rsiClass = 'pill-orange';
    rsiStatus = 'Strong Momentum / Near Overbought';
  }

  return (
    <div className="detail-metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
      {/* 52-Week Range Card */}
      <div className="detail-card" style={{ padding: 16, background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>52-Week Price Range</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{currentPosPct.toFixed(0)}% of 52W High</span>
        </div>

        {/* Progress Track */}
        <div style={{ position: 'relative', height: 8, background: 'var(--bg-soft)', borderRadius: 4, margin: '14px 0 8px 0' }}>
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: '100%',
              width: `${currentPosPct}%`,
              background: 'linear-gradient(90deg, var(--ind-red), var(--ind-green))',
              borderRadius: 4
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: -4,
              left: `${currentPosPct}%`,
              width: 16,
              height: 16,
              transform: 'translateX(-50%)',
              background: 'var(--text-primary)',
              borderRadius: '50%',
              boxShadow: '0 0 6px rgba(0,0,0,0.5)',
              border: '2px solid var(--surface)'
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          <span>Low: ₹{fmtPrice(w52L)}</span>
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>CMP: ₹{fmtPrice(cmp)}</span>
          <span>High: ₹{fmtPrice(w52H)}</span>
        </div>
      </div>

      {/* Technical Momentum Card */}
      <div className="detail-card" style={{ padding: 16, background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-soft)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Technical Momentum Indicators</span>
          <span className={`change-pill ${rsiClass}`} style={{ fontSize: '0.72rem' }}>{rsiStatus}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
          <div className="quick-metric-box">
            <span className="qm-label">RSI (14D)</span>
            <span className="qm-val" style={{ color: rsi <= 35 ? 'var(--ind-green)' : (rsi >= 65 ? 'var(--ind-orange)' : 'var(--text-primary)') }}>
              {fmt(rsi, 1)}
            </span>
          </div>

          <div className="quick-metric-box">
            <span className="qm-label">Market Cap</span>
            <span className="qm-val">₹{fmtMktCapCr(stock.mcap || ind.marketCap)}</span>
          </div>

          <div className="quick-metric-box">
            <span className="qm-label">20 DMA vs 50 DMA</span>
            <span className="qm-val" style={{ fontSize: '0.75rem' }}>
              ₹{fmtPrice(ind.ema20 || cmp)} / ₹{fmtPrice(ind.ema50 || cmp)}
            </span>
          </div>

          <div className="quick-metric-box">
            <span className="qm-label">200 DMA Baseline</span>
            <span className="qm-val" style={{ fontSize: '0.75rem' }}>
              ₹{fmtPrice(ind.ema200 || cmp)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
