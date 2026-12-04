import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fetchStocks, fetchLastUpdated, triggerRefreshAPI, getRefreshStatusAPI } from '../services/api.js';
import { scoreStock } from '../utils/technicalAnalysis.js';
import { cleanSector } from '../utils/formatters.js';
import { toast } from './ToastContext.jsx';

const ScreenerContext = createContext();

const KNOWN_TABS = new Set(['all', 'breakouts', 'reversals', 'watchlist', 'portfolio', 'planner']);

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

  // Bookmarks
  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem('screener-bookmarks');
      return new Set(saved ? JSON.parse(saved) : []);
    } catch (e) {
      return new Set();
    }
  });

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

  // Bookmark persistence helper
  const persistBookmarks = useCallback((nextSet) => {
    try {
      localStorage.setItem('screener-bookmarks', JSON.stringify(Array.from(nextSet)));
      return true;
    } catch (e) {
      toast.error({
        title: 'Failed to save changes',
        description: 'Could not update your watchlist in browser storage.'
      });
      return false;
    }
  }, []);

  const restoreBookmark = useCallback(
    (sym, stockName) => {
      setBookmarks((prev) => {
        if (prev.has(sym)) return prev;
        const next = new Set(prev);
        next.add(sym);
        if (persistBookmarks(next)) {
          toast.success({
            id: `watchlist-${sym}`,
            title: 'Restored to watchlist',
            description: `${stockName || sym} is back in your watchlist.`,
            duration: 3500
          });
        }
        return next;
      });
    },
    [persistBookmarks]
  );

  // Bookmark toggle
  const toggleBookmark = useCallback(
    (sym) => {
      const stockObj = rawStocks.find((s) => s.symbol === sym);
      const stockName = stockObj?.name || sym;
      const wasBookmarked = bookmarks.has(sym);

      const next = new Set(bookmarks);
      if (wasBookmarked) {
        next.delete(sym);
      } else {
        next.add(sym);
      }

      if (!persistBookmarks(next)) return;
      setBookmarks(next);

      if (wasBookmarked) {
        toast.info({
          id: `watchlist-${sym}`,
          title: 'Removed from watchlist',
          description: `${stockName} has been removed.`,
          duration: 4500,
          action: {
            label: 'Undo',
            onClick: () => restoreBookmark(sym, stockName)
          }
        });
      } else {
        toast.success({
          id: `watchlist-${sym}`,
          title: 'Added to watchlist',
          description: `${stockName} has been added.`,
          duration: 4000
        });
      }
    },
    [bookmarks, rawStocks, persistBookmarks, restoreBookmark]
  );

  // Batch add bookmarks (returns number of newly added symbols)
  const addBookmarks = useCallback(
    (symbols = [], { silent = false } = {}) => {
      if (!Array.isArray(symbols) || symbols.length === 0) return 0;
      const next = new Set(bookmarks);
      let addedCount = 0;

      for (const sym of symbols) {
        if (sym && !next.has(sym)) {
          next.add(sym);
          addedCount += 1;
        }
      }

      if (addedCount === 0) return 0;
      if (!persistBookmarks(next)) return 0;
      setBookmarks(next);

      if (!silent) {
        toast.success({
          title: 'Added to watchlist',
          description: `Added ${addedCount} ${addedCount === 1 ? 'stock' : 'stocks'} to your watchlist.`,
          duration: 4000
        });
      }
      return addedCount;
    },
    [bookmarks, persistBookmarks]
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
      const res = await triggerRefreshAPI(mode);
      if (res.status) {
        setRefreshState(res.status);
      }
      showToast('Data refresh initiated...', 'info');

      // Start Polling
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
