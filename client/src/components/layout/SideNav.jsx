import React from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import Icon from '../common/Icon.jsx';
import { Badge, Button } from '../common/UI.jsx';

const NAV_ITEMS = [
  { id: 'all', label: 'Dashboard', icon: 'layers' },
  { id: 'breakouts', label: 'Breakouts', icon: 'trending-up' },
  { id: 'reversals', label: 'Dip Reversals', icon: 'rotate-ccw' },
  { id: 'portfolio', label: 'Portfolio Tracker', icon: 'briefcase' },
  { id: 'planner', label: 'Investment Planner', icon: 'calculator' },
  { id: 'watchlist', label: 'Watchlist', icon: 'bookmark' }
];

export function SideNav() {
  const { currentTab, switchTab, sideNavOpen, setSideNavOpen, tabCounts } = useScreener();
  const touchStartX = React.useRef(null);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (dx < -50) setSideNavOpen(false);
    touchStartX.current = null;
  };

  return (
    <>
      {sideNavOpen && (
        <div
          className="ds-sidebar-backdrop"
          onClick={() => setSideNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`ds-sidebar ${sideNavOpen ? 'open' : ''}`}
        aria-label="Navigation Drawer"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="ds-sidebar-header">
          <div className="ds-brand">
            <div className="ds-brand-mark">
              <Icon name="line-chart" size={18} />
            </div>
            <div>
              <div className="ds-h3">Nifty Screener</div>
              <div className="ds-caption" style={{ textTransform: 'none', letterSpacing: 0 }}>
                NSE Swing & Momentum
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon="x"
            className="ds-sidebar-close"
            onClick={() => setSideNavOpen(false)}
            aria-label="Close navigation"
          />
        </div>

        <nav className="ds-sidebar-nav">
          <div className="ds-caption" style={{ padding: 'var(--space-2) var(--space-3)' }}>
            Navigation
          </div>

          {NAV_ITEMS.map((item) => {
            const isActive =
              currentTab === item.id || (item.id === 'all' && currentTab === 'detail');
            return (
              <button
                key={item.id}
                type="button"
                className={`ds-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => switchTab(item.id)}
              >
                <span className="ds-nav-item-left">
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="ds-sidebar-footer">
          <div className="ds-status-row">
            <span className="ds-status-dot" />
            <span>NSE Universe · Active</span>
          </div>
        </div>
      </aside>
    </>
  );
}
