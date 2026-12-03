import React, { useState } from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import { formatISTDate } from '../../utils/formatters.js';
import { SearchAutocomplete } from './SearchAutocomplete.jsx';
import { Badge, Button } from '../common/UI.jsx';
import Icon from '../common/Icon.jsx';
import BrandLogo from '../common/BrandLogo.jsx';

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
            <button
              type="button"
              className="ds-menu-btn inline-flex items-center justify-center p-1 text-accent bg-transparent border-0 cursor-pointer transition-transform active:scale-95 hover:opacity-80"
              onClick={() => setSideNavOpen((prev) => !prev)}
              aria-label="Open navigation menu"
              title="BreezyTrade Menu"
            >
              <BrandLogo size={26} />
            </button>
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

      {mobileSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[rgba(24,17,16,0.32)] backdrop-blur-[2px] p-3 pt-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search Stocks"
          onClick={() => setMobileSearchOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[22px] border border-[rgba(24,17,16,0.08)] bg-surface shadow-[0_20px_50px_rgba(24,17,16,0.16)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[rgba(24,17,16,0.06)]">
              <h2 className="text-[17px] font-normal text-ink tracking-tight">Search Stocks</h2>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="h-8 w-8 -mr-1.5 inline-flex items-center justify-center rounded-full text-ink-secondary hover:text-ink hover:bg-subtle/70 transition-colors cursor-pointer"
                aria-label="Close search"
              >
                <Icon name="x" size={18} />
              </button>
            </div>
            <div className="p-4">
              <SearchAutocomplete
                autoFocus
                inlineResults
                onSelectStock={(stock) => {
                  openStockDetail(stock);
                  setMobileSearchOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
