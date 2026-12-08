import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchStocks, fetchLastUpdated, triggerRefreshAPI, getRefreshStatusAPI } from '../services/api.js';
import { scoreStock } from '../utils/technicalAnalysis.js';
import { cleanSector } from '../utils/formatters.js';
import { toast } from './ToastContext.jsx';
import { useAuth } from './AuthContext.jsx';

const ScreenerContext = createContext();

const KNOWN_TABS = new Set(['all', 'portfolio', 'breakouts', 'reversals', 'watchlist', 'planner', 'profile']);

function parseRoute(pathname = '/') {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  const stockMatch = clean.match(/^\/stock\/([^/]+)$/i);
  if (stockMatch) {
    return { tab: 'detail', symbol: decodeURIComponent(stockMatch[1]).toUpperCase() };
  }
  const slug = clean.slice(1).toLowerCase();
  if (KNOWN_TABS.has(slug)) {
    return { tab: slug, symbol: null };
  }
  return { tab: 'all', symbol: null };
}

export function ScreenerProvider({ children }) {
  const { user, setAuthModalOpen } = useAuth();
  const initialRoute = parseRoute(typeof window !== 'undefined' ? window.location.pathname : '/');
  const [rawStocks, setRawStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Navigation & View states
  const [currentTab, setCurrentTab] = useState(initialRoute.tab);
  const [routeSymbol, setRouteSymbol] = useState(initialRoute.symbol);
  const [selectedStock, setSelectedStock] = useState(null);
  const [expandedSym, setExpandedSym] = useState(null); // Inline table accordion row preview
  const [sideNavOpen, setSideNavOpen] = useState(false);

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('all');
  const [sortKey, setSortKey] = useState('mcap');
  const [sortDir, setSortDir] = useState('desc');

  // Bookmarks (Watchlist — synced to MongoDB user by stockId)
  const [bookmarks, setBookmarks] = useState(() => new Set());
  const [userLists, setUserLists] = useState(null);
  const [userPlans, setUserPlans] = useState(null);

  useEffect(() => {
    if (!user) {
      setBookmarks(new Set());
      setUserLists(null);
      setUserPlans(null);
      return;
    }

    let active = true;
    fetch('/api/watchlist', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const syms = (data.stockIds || []).map((id) => String(id).replace(/^NSE:/, ''));
        setBookmarks(new Set(syms));
        setUserLists(Array.isArray(data.lists) ? data.lists : []);
        setUserPlans(data.plans && typeof data.plans === 'object' ? data.plans : {});
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  // Multi-stage Pipeline status
  const [refreshState, setRefreshState] = useState({
    running: false,
    stage: 'Analysis Complete',
    stageNumber: 8,
    totalStages: 8,
    progress: 100,
    currentStock: '',
    completedCount: 0,
    totalStocks: 0,
    error: null
  });

  const pollingRef = useRef(null);

  const showToast = useCallback((message, type = 'info', duration = 4000, options = {}) => {
    const fn = toast[type] || toast.info;
    return fn(message, { duration, ...options });
  }, []);

  // Initial load
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fast fetch last updated
      fetchLastUpdated().then((d) => {
        if (d?.lastUpdated) setLastUpdated(d.lastUpdated);
      }).catch(() => {});

      const data = await fetchStocks();
      if (data && Array.isArray(data.stocks)) {
        setRawStocks(data.stocks);
      } else {
        setRawStocks([]);
      }
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Scored stocks memo
  const allStocks = useMemo(() => {
    return rawStocks.map((s) => scoreStock(s));
  }, [rawStocks]);

  // Sector list memo
  const sectors = useMemo(() => {
    const set = new Set();
    allStocks.forEach((s) => {
      if (s.sector) set.add(cleanSector(s.sector));
    });
    return Array.from(set).sort();
  }, [allStocks]);

  const toStockId = useCallback(
    (sym) => {
      const found = rawStocks.find((s) => s.symbol === sym);
      return found?.stockId || `NSE:${sym}`;
    },
    [rawStocks]
  );

  // Bookmark toggle (authenticated — stores only stockId in MongoDB)
  const toggleBookmark = useCallback(
    async (sym) => {
      if (!user) {
        setAuthModalOpen(true);
        return;
      }

      const stockId = toStockId(sym);
      const wasBookmarked = bookmarks.has(sym);
      const optimistic = new Set(bookmarks);
      if (wasBookmarked) optimistic.delete(sym);
      else optimistic.add(sym);
      setBookmarks(optimistic);

      try {
        const res = await fetch('/api/watchlist/toggle', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stockId })
        });
        if (!res.ok) throw new Error('Failed to update watchlist');
        const data = await res.json();
        const syms = (data.stockIds || []).map((id) => String(id).replace(/^NSE:/, ''));
        setBookmarks(new Set(syms));
      } catch {
        setBookmarks(bookmarks);
      }
    },
    [user, setAuthModalOpen, toStockId, bookmarks]
  );

  // Batch add bookmarks (stores only stockIds in MongoDB)
  const addBookmarks = useCallback(
    async (symbols = [], { listId = null } = {}) => {
      if (!user) {
        setAuthModalOpen(true);
        return 0;
      }
      if (!Array.isArray(symbols) || symbols.length === 0) return 0;

      const stockIds = symbols.map((sym) => toStockId(sym));
      try {
        const res = await fetch('/api/watchlist/batch', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stockIds, listId })
        });
        if (!res.ok) throw new Error('Failed to add stocks');
        const data = await res.json();
        const syms = (data.stockIds || []).map((id) => String(id).replace(/^NSE:/, ''));
        setBookmarks(new Set(syms));
        if (Array.isArray(data.lists)) setUserLists(data.lists);
        return data.addedCount || symbols.length;
      } catch {
        return 0;
      }
    },
    [user, setAuthModalOpen, toStockId]
  );

  // Tab counts
  const tabCounts = useMemo(() => ({
    all: allStocks.length
  }), [allStocks]);

  // Resolve URL /stock/:symbol once allStocks loads, and sync browser back/forward
  useEffect(() => {
    if (currentTab !== 'detail' || !routeSymbol) return;
    const found = allStocks.find((s) => s.symbol === routeSymbol);
    if (found) {
      setSelectedStock(found);
    } else if (!loading) {
      setSelectedStock({ symbol: routeSymbol, name: routeSymbol });
    }
  }, [currentTab, routeSymbol, allStocks, loading]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(window.location.pathname);
      setCurrentTab(next.tab);
      setRouteSymbol(next.symbol);
      if (next.tab !== 'detail') {
        setSelectedStock(null);
      }
      setSideNavOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Navigation handlers
  const switchTab = useCallback((tabId) => {
    setCurrentTab(tabId);
    setSideNavOpen(false);
    if (tabId !== 'detail') {
      setSelectedStock(null);
      setRouteSymbol(null);
      const nextPath = tabId === 'all' ? '/' : `/${tabId}`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openStockDetail = useCallback((stock) => {
    setSelectedStock(stock);
    setRouteSymbol(stock.symbol);
    setCurrentTab('detail');
    setSideNavOpen(false);
    const nextPath = `/stock/${encodeURIComponent(stock.symbol)}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const backFromStockDetail = useCallback(() => {
    setCurrentTab('all');
    setSelectedStock(null);
    setRouteSymbol(null);
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }, []);

  // Sort handler
  const handleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }, [sortKey]);

  // Trigger Refresh & Polling
  const startRefresh = useCallback(async (mode = 'full') => {
    if (refreshState.running) return;
    try {
      setRefreshState((prev) => ({
        ...prev,
        running: true,
        error: null,
        stage: 'Syncing live market data...'
      }));

      const res = await triggerRefreshAPI(mode);
      if (res.status) {
        setRefreshState(res.status);
      }

      // Synchronous live scan already finished on the server
      if (res.status && !res.status.running) {
        if (!res.status.error) {
          showToast('Data refreshed successfully!', 'success');
          await loadData();
        } else {
          showToast(`Refresh failed: ${res.status.error}`, 'error');
        }
        return;
      }

      showToast('Data refresh initiated...', 'info');

      // Start Polling for background EOD/incremental pipeline
      if (pollingRef.current) clearInterval(pollingRef.current);
      pollingRef.current = setInterval(async () => {
        try {
          const status = await getRefreshStatusAPI();
          setRefreshState(status);
          if (!status.running) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
            if (!status.error) {
              showToast('Data refreshed successfully!', 'success');
              loadData();
            } else {
              showToast(`Refresh ended: ${status.error}`, 'error');
            }
          }
        } catch (e) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      }, 1500);
    } catch (err) {
      if (String(err.message || '').toLowerCase().includes('already in progress')) {
        try {
          const status = await getRefreshStatusAPI();
          setRefreshState(status);
          if (status.running) {
            showToast('Refresh already in progress...', 'info');
            if (pollingRef.current) clearInterval(pollingRef.current);
            pollingRef.current = setInterval(async () => {
              try {
                const nextStatus = await getRefreshStatusAPI();
                setRefreshState(nextStatus);
                if (!nextStatus.running) {
                  clearInterval(pollingRef.current);
                  pollingRef.current = null;
                  if (!nextStatus.error) {
                    showToast('Data refreshed successfully!', 'success');
                    loadData();
                  } else {
                    showToast(`Refresh ended: ${nextStatus.error}`, 'error');
                  }
                }
              } catch (e) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
              }
            }, 1500);
            return;
          }
        } catch (_) {}
      }
      setRefreshState((prev) => ({ ...prev, running: false, error: err.message }));
      showToast(err.message, 'error');
    }
  }, [refreshState.running, showToast, loadData]);

  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  return (
    <ScreenerContext.Provider
      value={{
        rawStocks,
        allStocks,
        loading,
        error,
        lastUpdated,
        currentTab,
        selectedStock,
        expandedSym,
        sideNavOpen,
        searchQuery,
        selectedSector,
        sortKey,
        sortDir,
        bookmarks,
        userLists,
        setUserLists,
        userPlans,
        setUserPlans,
        refreshState,
        sectors,
        tabCounts,
        setSearchQuery,
        setSelectedSector,
        setExpandedSym,
        setSideNavOpen,
        switchTab,
        openStockDetail,
        backFromStockDetail,
        handleSort,
        toggleBookmark,
        addBookmarks,
        startRefresh,
        showToast,
        loadData
      }}
    >
      {children}
    </ScreenerContext.Provider>
  );
}

export function useScreener() {
  const context = useContext(ScreenerContext);
  if (!context) throw new Error('useScreener must be used within ScreenerProvider');
  return context;
}
