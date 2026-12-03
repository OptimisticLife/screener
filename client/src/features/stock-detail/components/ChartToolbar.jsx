import React from 'react';
import Icon from '../../../components/common/Icon.jsx';

export function ChartToolbar({
  range,
  onRangeChange,
  overlays,
  onToggleOverlay,
  chartType,
  onToggleChartType
}) {
  return (
    <div className="chart-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: '10px 16px', background: 'var(--bg-soft)', borderRadius: 'var(--radius-md) var(--radius-md) 0 0', borderBottom: '1px solid var(--border-soft)' }}>
      {/* Left: Timeframe range */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', marginRight: 4 }}>
          Range:
        </span>
        {['1y', '2y', '3y'].map((r) => (
          <button
            key={r}
            type="button"
            className={`btn-pill-toggle ${range === r ? 'active' : ''}`}
            onClick={() => onRangeChange(r)}
            style={{ textTransform: 'uppercase', fontSize: '0.72rem', padding: '3px 10px' }}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Right: Technical Overlays & Chart Type */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          Overlays:
        </span>

        <button
          type="button"
          className={`btn-pill-toggle ${overlays.bb ? 'active' : ''}`}
          onClick={() => onToggleOverlay('bb')}
          title="Bollinger Bands (20, 2)"
          style={{ fontSize: '0.72rem', padding: '3px 8px' }}
        >
          BB
        </button>

        <button
          type="button"
          className={`btn-pill-toggle ${overlays.vwap ? 'active' : ''}`}
          onClick={() => onToggleOverlay('vwap')}
          title="Volume Weighted Average Price"
          style={{ fontSize: '0.72rem', padding: '3px 8px' }}
        >
          VWAP
        </button>

        <button
          type="button"
          className={`btn-pill-toggle ${overlays.ema ? 'active' : ''}`}
          onClick={() => onToggleOverlay('ema')}
          title="Exponential Moving Average (20 & 50)"
          style={{ fontSize: '0.72rem', padding: '3px 8px' }}
        >
          EMA
        </button>

        <button
          type="button"
          className={`btn-pill-toggle ${chartType === 'area' ? 'active' : ''}`}
          onClick={onToggleChartType}
          title="Switch Candle / Area Chart"
          style={{ fontSize: '0.72rem', padding: '3px 8px', marginLeft: 4 }}
        >
          <Icon name={chartType === 'area' ? 'trending-up' : 'bar-chart-2'} size={12} />
        </button>
      </div>
    </div>
  );
}
