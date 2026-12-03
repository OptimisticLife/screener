import React, { useState } from 'react';
import { fmt, fmtPrice } from '../../../utils/formatters.js';

export function QuickTradeCalculator({ stock }) {
  const ind = stock.indicators || {};
  const setup = stock.setup || {};
  const cmp = ind.latestClose || stock.price || 0;

  const [capital, setCapital] = useState(25000);
  const [target, setTarget] = useState(setup.target || +(cmp * 1.06).toFixed(2));
  const [stopLoss, setStopLoss] = useState(setup.stopLoss || +(cmp * 0.975).toFixed(2));

  const shares = cmp > 0 ? Math.max(1, Math.floor(capital / cmp)) : 0;
  const investedAmount = shares * cmp;
  const potentialProfit = shares * (target - cmp);
  const potentialLoss = shares * (cmp - stopLoss);
  const profitPct = cmp > 0 ? +(((target - cmp) / cmp) * 100).toFixed(1) : 0;
  const lossPct = cmp > 0 ? +(((cmp - stopLoss) / cmp) * 100).toFixed(1) : 0;
  const riskReward = potentialLoss > 0 ? (potentialProfit / potentialLoss).toFixed(1) : '—';

  return (
    <div className="detail-card" style={{ padding: 18, background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-soft)', marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="calculator" size={16} color="var(--accent)" />
          <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Quick Swing Position Sizer & Execution
          </h3>
        </div>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Risk : Reward 1:{riskReward}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="form-group">
          <label className="form-label" style={{ fontSize: '0.75rem' }}>Allocated Capital (₹):</label>
          <input
            type="number"
            className="sf-input"
            value={capital}
            step="5000"
            onChange={(e) => setCapital(parseFloat(e.target.value) || 0)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ fontSize: '0.75rem' }}>Target Price (₹):</label>
          <input
            type="number"
            className="sf-input"
            value={target}
            step="0.05"
            onChange={(e) => setTarget(parseFloat(e.target.value) || 0)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ fontSize: '0.75rem' }}>Stop Loss (₹):</label>
          <input
            type="number"
            className="sf-input"
            value={stopLoss}
            step="0.05"
            onChange={(e) => setStopLoss(parseFloat(e.target.value) || 0)}
          />
        </div>
      </div>

      {/* Outcome Projection Line */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          padding: 12,
          background: 'var(--bg-soft)',
          borderRadius: 'var(--radius-sm)',
          marginTop: 14
        }}
      >
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Quantity: </span>
            <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{shares} Shares</strong>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Invested: </span>
            <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>₹{fmtPrice(investedAmount)}</strong>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Target Gain (+{profitPct}%): </span>
            <strong className="text-green" style={{ fontSize: '0.85rem' }}>+₹{fmtPrice(potentialProfit)}</strong>
          </div>
          <div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Max Loss (-{lossPct}%): </span>
            <strong className="text-red" style={{ fontSize: '0.85rem' }}>-₹{fmtPrice(potentialLoss)}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
