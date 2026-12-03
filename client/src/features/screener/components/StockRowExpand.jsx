import React from 'react';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { fmt, fmtPrice } from '../../../utils/formatters.js';
import Icon from '../../../components/common/Icon.jsx';

export function StockRowExpand({ stock }) {
  const { openStockDetail } = useScreener();
  const ind = stock.indicators || {};
  const setup = stock.setup || {};

  const cmp = ind.latestClose || stock.price || 0;
  const target = setup.target || +(cmp * 1.06).toFixed(2);
  const stopLoss = setup.stopLoss || +(cmp * 0.975).toFixed(2);

  const riskPct = setup.riskPct || +(((cmp - stopLoss) / cmp) * 100).toFixed(1);
  const targetPct = setup.targetPct || +(((target - cmp) / cmp) * 100).toFixed(1);

  return (
    <tr className="expand-row">
      <td colSpan={8} style={{ padding: '0 20px 20px 20px', background: 'var(--bg-soft)' }}>
        <div className="expand-panel-card" style={{ padding: 18, borderRadius: 'var(--radius-md)', background: 'var(--surface)', border: '1px solid var(--border-soft)' }}>
          {/* Top banner */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{setup.title || 'Swing Strategy Setup'}</span>
                <span className={`strategy-badge ${setup.badgeClass || 'badge-range'}`}>{setup.badge || 'Setup'}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                {setup.desc || 'Technical consolidation setup targeting momentum continuation'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '5px 14px', fontSize: '0.78rem' }}
                onClick={() => openStockDetail(stock)}
              >
                <span>Full Chart & Intel</span>
                <Icon name="arrow-right" size={13} style={{ marginLeft: 4 }} />
              </button>
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            <div className="quick-metric-box">
              <span className="qm-label">Target (+{targetPct}%)</span>
              <span className="qm-val text-green">₹{fmtPrice(target)}</span>
            </div>

            <div className="quick-metric-box">
              <span className="qm-label">Stop Loss (-{riskPct}%)</span>
              <span className="qm-val text-red">₹{fmtPrice(stopLoss)}</span>
            </div>

            <div className="quick-metric-box">
              <span className="qm-label">RSI (14D)</span>
              <span className="qm-val">{fmt(ind.rsi14 || 50, 1)}</span>
            </div>

            <div className="quick-metric-box">
              <span className="qm-label">52W Range</span>
              <span className="qm-val" style={{ fontSize: '0.78rem' }}>
                ₹{fmtPrice(ind.week52Low)} — ₹{fmtPrice(ind.week52High)}
              </span>
            </div>

            <div className="quick-metric-box">
              <span className="qm-label">EMA-20 / EMA-50</span>
              <span className="qm-val" style={{ fontSize: '0.78rem' }}>
                ₹{fmtPrice(ind.ema20 || cmp)} / ₹{fmtPrice(ind.ema50 || cmp)}
              </span>
            </div>

            <div className="quick-metric-box">
              <span className="qm-label">Expected Horizon</span>
              <span className="qm-val">{setup.duration || '3 - 8 Days'}</span>
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}
