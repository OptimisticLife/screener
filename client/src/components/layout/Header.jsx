import React, { useState } from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import { formatISTDate } from '../../utils/formatters.js';
import { SearchAutocomplete } from './SearchAutocomplete.jsx';
import { Badge, BottomSheet, Button } from '../common/UI.jsx';
import Icon from '../common/Icon.jsx';

export function Header() {
  const {
    currentTab,
    selectedStock,
    setSideNavOpen,
    openStockDetail,
    backFromStockDetail,
    tabCounts,
    lastUpdated,
    refreshState,
    startRefresh
  } = useScreener();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  let title = 'Market Intelligence';

  if (currentTab === 'breakouts') {
    title = 'Resistance Breakouts';
  } else if (currentTab === 'reversals') {
    title = 'Dip Reversals';
  } else if (currentTab === 'portfolio') {
    title = 'Portfolio Tracker';
  } else if (currentTab === 'planner') {
    title = 'Investment Planner';
  } else if (currentTab === 'watchlist') {
    title = 'Watchlist';
  } else if (currentTab === 'detail' && selectedStock) {
    title = selectedStock.symbol;
  }

  const isDetail = currentTab === 'detail' && !!selectedStock;

  return (
    <>
      <header className="ds-header">
        <div className="ds-header-left">
          {isDetail ? (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              icon="arrow-left"
              onClick={backFromStockDetail}
              aria-label="Back to All Stocks"
            />
          ) : (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              icon="menu"
              className="ds-menu-btn"
              onClick={() => setSideNavOpen((prev) => !prev)}
              aria-label="Open navigation menu"
            />
          )}

          <div className="ds-header-title-wrap">
            <h1 className="ds-h2 ds-header-title">{title}</h1>
          </div>
        </div>

        <div className="ds-desktop-search">
          <SearchAutocomplete />
        </div>

        <div className="ds-header-right">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            icon="search"
            className="ds-mobile-search-btn"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Search stocks"
          />

          <div className="ds-header-status-slot">
            <Badge
              tone={refreshState.running ? 'accent' : 'neutral'}
              icon="clock"
              className="ds-updated-pill ds-num w-full justify-center"
              title={refreshState.stage || 'Last updated (IST)'}
            >
              {refreshState.running
                ? `${Number(refreshState.progress || 0).toFixed(1)}%`
                : formatISTDate(lastUpdated)}
            </Badge>
          </div>

          <Button
            variant="secondary"
            size="sm"
            iconOnly
            onClick={() => startRefresh('full')}
            disabled={refreshState.running}
            title="Refresh market data"
            aria-label="Refresh market data"
          >
            <span className={refreshState.running ? 'spin' : ''} style={{ display: 'inline-flex' }}>
              <Icon name="refresh-cw" size={15} />
            </span>
          </Button>
        </div>
      </header>

      <BottomSheet
        isOpen={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
        title="Search Stocks"
      >
        <SearchAutocomplete
          onSelectStock={(stock) => {
            openStockDetail(stock);
            setMobileSearchOpen(false);
          }}
        />
      </BottomSheet>
    </>
  );
}
