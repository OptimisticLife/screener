import React from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import Icon from '../common/Icon.jsx';

export function BottomNav() {
  const { currentTab, switchTab, setSideNavOpen } = useScreener();

  const items = [
    { id: 'all', label: 'Dashboard', icon: 'layers' },
    { id: 'breakouts', label: 'Breakouts', icon: 'trending-up' },
    { id: 'watchlist', label: 'Watchlist', icon: 'bookmark' }
  ];

  return (
    <nav className="ds-bottom-nav" aria-label="Mobile navigation">
      {items.map((item) => {
        const isActive = currentTab === item.id || (item.id === 'all' && currentTab === 'detail');
        return (
          <button
            key={item.id}
            type="button"
            className={`ds-bottom-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => switchTab(item.id)}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        className="ds-bottom-nav-item"
        onClick={() => setSideNavOpen(true)}
      >
        <Icon name="menu" size={19} />
        <span>More</span>
      </button>
    </nav>
  );
}
