import React, { useState } from 'react';
import { StockRow } from './StockRow.jsx';
import Icon from '../../../components/common/Icon.jsx';

export function SectorGroup({ sectorName, stocks, expandedSym, onToggleExpand }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Compute sector averages
  const avgDaily = stocks.reduce((sum, s) => sum + (s.indicators?.dailyChangePercent || s.changePercent || 0), 0) / (stocks.length || 1);

  return (
    <React.Fragment>
      {/* Sector Header Divider */}
      <tr
        className="sector-header-row"
        onClick={() => setIsCollapsed((prev) => !prev)}
        style={{ cursor: 'pointer' }}
      >
        <td colSpan={8} className="sector-header-cell">
          <div className="sector-header-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon name={isCollapsed ? 'chevron-right' : 'chevron-down'} size={14} />
              <span className="sector-title-text">{sectorName}</span>
              <span className="sector-badge-count">{stocks.length}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Avg Daily:{' '}
                <span className={avgDaily >= 0 ? 'text-green' : 'text-red'} style={{ fontWeight: 600 }}>
                  {avgDaily >= 0 ? '+' : ''}{avgDaily.toFixed(2)}%
                </span>
              </span>
            </div>
          </div>
        </td>
      </tr>

      {/* Sector Stock Rows */}
      {!isCollapsed &&
        stocks.map((stock) => (
          <StockRow
            key={stock.symbol}
            stock={stock}
            isExpanded={expandedSym === stock.symbol}
            onToggleExpand={onToggleExpand}
          />
        ))}
    </React.Fragment>
  );
}
