import React, { useState } from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatISTDate } from '../../utils/formatters.js';
import { SearchAutocomplete } from './SearchAutocomplete.jsx';
import { Badge, Button } from '../common/UI.jsx';
import Icon from '../common/Icon.jsx';
import BrandLogo from '../common/BrandLogo.jsx';
import { UserAvatar } from '../auth/UserAvatar.jsx';

export function Header() {
  const {
    currentTab,
    selectedStock,
    setSideNavOpen,
    openStockDetail,
    backFromStockDetail,
    switchTab,
    tabCounts,
    lastUpdated,
    refreshState,
    startRefresh
  } = useScreener();
  const { user, setAuthModalOpen } = useAuth();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  let title = 'Market Intelligence';

  if (currentTab === 'breakouts') {
    title = 'Resistance Breakouts';
  } else if (currentTab === 'reversals') {
    title = 'Dip Reversals';
  } else if (currentTab === 'planner') {
    title = 'Investment Planner';
  } else if (currentTab === 'watchlist') {
    title = 'Watchlist';
  } else if (currentTab === 'portfolio') {
    title = 'Portfolio';
  } else if (currentTab === 'profile') {
    title = 'Profile';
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
            {refreshState.running ? (
              <div
                className="relative overflow-hidden inline-flex items-center justify-center gap-2 w-full h-7 rounded-full border border-[rgba(143,74,50,0.25)] bg-accent-soft/60 px-3 text-[11.5px] font-normal text-accent ds-num"
                title={refreshState.stage || 'Syncing market data...'}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-accent/15 transition-all duration-300 ease-out"
                  style={{ width: `${Math.min(100, Math.max(4, Number(refreshState.progress || 0)))}%` }}
                />
                <span className="relative h-1.5 w-1.5 rounded-full bg-accent animate-pulse shrink-0" />
                <span className="relative whitespace-nowrap">
                  Syncing {Math.round(Number(refreshState.progress || 0))}%
                </span>
              </div>
            ) : (
              <div
                className="inline-flex items-center justify-end gap-1.5 w-full text-[12px] font-normal text-ink ds-num whitespace-nowrap"
                title="Last updated (IST)"
              >
                <Icon name="clock" size={13} className="text-ink shrink-0" />
                <span>{formatISTDate(lastUpdated)}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => startRefresh('full')}
            disabled={refreshState.running}
            title={refreshState.running ? (refreshState.stage || 'Syncing...') : 'Refresh market data'}
            aria-label="Refresh market data"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-transparent border-0 text-ink hover:bg-subtle/60 hover:text-accent transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            <span className={`inline-flex ${refreshState.running ? 'animate-spin' : ''}`}>
              <Icon name="rotate-cw" size={16} />
            </span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => switchTab('profile')}
              title={`${user.displayName} · Profile`}
              aria-label="Open Profile"
              className="inline-flex items-center gap-2 rounded-full p-0.5 hover:bg-subtle/60 transition-colors cursor-pointer"
            >
              <UserAvatar user={user} size="sm" />
            </button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAuthModalOpen(true)}
              className="shrink-0"
            >
              Sign In
            </Button>
          )}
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
