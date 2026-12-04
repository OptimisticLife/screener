import React, { lazy, Suspense } from 'react';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { ScreenerProvider, useScreener } from '../context/ScreenerContext.jsx';

import { SideNav } from '../components/layout/SideNav.jsx';
import { Header } from '../components/layout/Header.jsx';
import { BottomNav } from '../components/layout/BottomNav.jsx';
import { ToastContainer } from '../components/layout/ToastContainer.jsx';
import { Button, Card } from '../components/common/UI.jsx';
import { DashboardSkeleton, StockDetailSkeleton } from '../components/common/PageSkeletons.jsx';

// Code-split modular views
const DashboardView = lazy(() => import('../features/dashboard/components/DashboardView.jsx').then((m) => ({ default: m.DashboardView })));
const StockDetailPage = lazy(() => import('../features/stock-detail/components/StockDetailPage.jsx').then((m) => ({ default: m.StockDetailPage })));
const WatchlistView = lazy(() => import('../features/watchlist/components/WatchlistView.jsx').then((m) => ({ default: m.WatchlistView })));

function NullifiedPage({ title }) {
  const { switchTab } = useScreener();
  return (
    <div style={{ padding: 'var(--space-8) 0', maxWidth: 460, margin: '0 auto' }}>
      <Card style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', alignItems: 'center' }}>
        <h2 className="ds-h2">{title}</h2>
        <p className="ds-subtitle">
          This section is temporarily paused while we standardize the stock listing and detail experience.
        </p>
        <Button variant="primary" icon="arrow-left" onClick={() => switchTab('all')}>
          Back to All Stocks
        </Button>
      </Card>
    </div>
  );
}

function MainContent() {
  const { currentTab, selectedStock } = useScreener();

  const loadingFallback =
    currentTab === 'detail' ? <StockDetailSkeleton /> : <DashboardSkeleton />;

  return (
    <Suspense fallback={loadingFallback}>
      {currentTab === 'detail' ? (
        selectedStock ? (
          <StockDetailPage stock={selectedStock} />
        ) : (
          <StockDetailSkeleton />
        )
      ) : currentTab === 'breakouts' ? (
        <NullifiedPage title="Resistance Breakouts" />
      ) : currentTab === 'reversals' ? (
        <NullifiedPage title="Dip Reversals" />
      ) : currentTab === 'watchlist' ? (
        <WatchlistView />
      ) : currentTab === 'portfolio' ? (
        <NullifiedPage title="Portfolio Tracker" />
      ) : currentTab === 'planner' ? (
        <NullifiedPage title="Investment Planner" />
      ) : (
        <DashboardView />
      )}
    </Suspense>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ScreenerProvider>
          <div className="ds-shell">
            <SideNav />
            <div className="ds-workspace">
              <Header />
              <main className="ds-main flex-1 flex flex-col">
                <div className="flex-1">
                  <MainContent />
                </div>
                <footer className="mt-auto pt-10 pb-2 border-t border-[rgba(24,17,16,0.06)] flex items-center justify-between text-[11px] font-normal tracking-wide text-ink-muted/75 select-none pointer-events-none">
                  <span>BreezyTrade</span>
                  <span>Nifty 500 Market Intelligence</span>
                </footer>
              </main>
            </div>
            <BottomNav />
            <ToastContainer />
          </div>
        </ScreenerProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
