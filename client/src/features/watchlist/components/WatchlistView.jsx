import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { Card, CardContent } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { toast } from '../../../context/ToastContext.jsx';
import { fetchMarketNews, fetchStockNews } from '../../../services/api.js';
import {
  appendWatchlistHistory,
  DEFAULT_LISTS,
  getEntryStatus,
  loadWatchlistLists,
  loadWatchlistPlans,
  saveWatchlistLists,
  saveWatchlistPlans
} from '../utils/watchlistStore.js';
import { buildWatchlistIntelligence } from '../utils/watchlistIntelligence.js';
import { WatchlistHeader } from './WatchlistHeader.jsx';
import { WatchlistCategoryTabs } from './WatchlistCategoryTabs.jsx';
import { WatchlistIntelligence } from './WatchlistIntelligence.jsx';
import { WatchlistPredictions } from './WatchlistPredictions.jsx';
import { WatchlistStockList } from './WatchlistStockList.jsx';
import { WatchlistNews } from './WatchlistNews.jsx';
import { WatchlistEmptyState } from './WatchlistEmptyState.jsx';
import { EntryPlanDialog } from './EntryPlanDialog.jsx';
import { AddStocksModal } from './AddStocksModal.jsx';

export function WatchlistView() {
  const {
    allStocks,
    bookmarks,
    userLists,
    userPlans,
    toggleBookmark,
    addBookmarks,
    openStockDetail,
    switchTab
  } = useScreener();
  const { user, setAuthModalOpen } = useAuth();

  const [lists, setLists] = useState(() => loadWatchlistLists());
  const [activeListId, setActiveListId] = useState('all');
  const [plans, setPlans] = useState(() => loadWatchlistPlans());

  // Sync lists & plans from MongoDB user profile when loaded
  useEffect(() => {
    if (!user) return;
    if (Array.isArray(userLists)) {
      const custom = userLists.map((l) => ({
        ...l,
        symbols: (l.stockIds || l.symbols || []).map((id) => String(id).replace(/^NSE:/, ''))
      }));
      const merged = [DEFAULT_LISTS[0], ...DEFAULT_LISTS.slice(1).map((def) => {
        const found = custom.find((c) => c.id === def.id);
        return found ? { ...def, symbols: found.symbols } : def;
      }), ...custom.filter((c) => !DEFAULT_LISTS.some((d) => d.id === c.id))];
      setLists(merged);
    }
    if (userPlans && typeof userPlans === 'object') {
      const mapped = {};
      for (const [key, val] of Object.entries(userPlans)) {
        mapped[String(key).replace(/^NSE:/, '')] = val;
      }
      setPlans(mapped);
    }
  }, [user, userLists, userPlans]);

  const persistListsRemote = useCallback(
    (nextLists) => {
      saveWatchlistLists(nextLists);
      if (!user) return;
      const payloadLists = nextLists
        .filter((l) => l.id !== 'all')
        .map((l) => ({
          id: l.id,
          name: l.name,
          defaultGroup: Boolean(l.defaultGroup),
          stockIds: (l.symbols || []).map((sym) => `NSE:${sym}`)
        }));
      fetch('/api/watchlist/lists', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lists: payloadLists })
      }).catch(() => {});
    },
    [user]
  );
  const [period, setPeriod] = useState('1D');
  const [planStock, setPlanStock] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [inlineNotice, setInlineNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const showInlineNotice = useCallback((notice) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setInlineNotice(notice);
    noticeTimerRef.current = setTimeout(() => {
      setInlineNotice(null);
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const [newsState, setNewsState] = useState({ loading: false, items: [] });

  // All saved stocks in user's wishlist
  const savedStocks = useMemo(() => {
    const bySym = new Map(allStocks.map((s) => [s.symbol, s]));
    const result = [];
    bookmarks.forEach((sym) => {
      const s = bySym.get(sym);
      if (s) result.push(s);
    });
    return result;
  }, [allStocks, bookmarks]);

  const savedStockMap = useMemo(
    () => new Map(savedStocks.map((s) => [s.symbol, s])),
    [savedStocks]
  );

  // Fetch relevant news for saved stocks
  useEffect(() => {
    if (savedStocks.length === 0) {
      setNewsState({ loading: false, items: [] });
      return;
    }

    let active = true;
    setNewsState((prev) => ({ ...prev, loading: true }));

    const savedSymbols = new Set(savedStocks.map((s) => s.symbol));
    const topSymbols = savedStocks.slice(0, 5).map((s) => s.symbol);

    Promise.all([
      fetchMarketNews().catch(() => ({ news: [] })),
      ...topSymbols.map((sym) =>
        fetchStockNews(sym)
          .then((res) => (res?.news || []).map((n) => ({ ...n, symbol: sym })))
          .catch(() => [])
      )
    ]).then(([marketRes, ...perStockLists]) => {
      if (!active) return;

      const marketMatches = (marketRes?.news || []).filter(
        (n) => n.symbol && savedSymbols.has(n.symbol)
      );

      const combined = [...perStockLists.flat(), ...marketMatches];
      const seen = new Set();
      const deduped = [];

      for (const item of combined) {
        const key = `${item.symbol}:${(item.title || '').toLowerCase().slice(0, 48)}`;
        if (seen.has(key) || !item.title) continue;
        seen.add(key);
        deduped.push(item);
      }

      setNewsState({ loading: false, items: deduped.slice(0, 12) });
    });

    return () => {
      active = false;
    };
  }, [savedStocks]);

  // Helper to resolve which stocks belong to a category tab
  const getStocksForList = useCallback(
    (list) => {
      if (!list || list.id === 'all') return savedStocks;
      const assigned = new Set(list.symbols || []);
      if (list.id === 'breakouts') {
        return savedStocks.filter(
          (s) => assigned.has(s.symbol) || s.setup?.type === 'breakout' || s._breakout
        );
      }
      if (list.id === 'dips') {
        return savedStocks.filter(
          (s) => assigned.has(s.symbol) || s.setup?.type === 'reversal' || s._reversal
        );
      }
      return savedStocks.filter((s) => assigned.has(s.symbol));
    },
    [savedStocks]
  );

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) || lists[0],
    [lists, activeListId]
  );

  const visibleStocks = useMemo(
    () => getStocksForList(activeList),
    [getStocksForList, activeList]
  );

  // Overview metrics
  const overview = useMemo(() => {
    let positive = 0;
    let negative = 0;
    let nearEntry = 0;

    for (const s of savedStocks) {
      const chg = Number(s.changePercent ?? s.indicators?.dailyChangePercent ?? 0);
      if (chg > 0) positive += 1;
      else if (chg < 0) negative += 1;

      const price = Number(s.price ?? s.indicators?.latestClose ?? 0);
      const status = getEntryStatus(price, plans[s.symbol]);
      if (status?.state === 'approaching' || status?.state === 'crossed') {
        nearEntry += 1;
      }
    }

    return {
      total: savedStocks.length,
      positive,
      negative,
      nearEntry
    };
  }, [savedStocks, plans]);

  // Watchlist Intelligence
  const observations = useMemo(
    () =>
      buildWatchlistIntelligence({
        stocks: savedStocks,
        plans,
        news: newsState.items
      }),
    [savedStocks, plans, newsState.items]
  );

  // List CRUD handlers
  const handleCreateList = useCallback(
    (name) => {
      const id = `custom-${Date.now().toString(36)}`;
      setLists((prev) => {
        const next = [...prev, { id, name, symbols: [] }];
        persistListsRemote(next);
        return next;
      });
      setActiveListId(id);
    },
    [persistListsRemote]
  );

  const handleRenameList = useCallback(
    (id, name) => {
      setLists((prev) => {
        const next = prev.map((l) => (l.id === id ? { ...l, name } : l));
        persistListsRemote(next);
        return next;
      });
    },
    [persistListsRemote]
  );

  const handleDeleteList = useCallback(
    (id) => {
      setLists((prev) => {
        const next = prev.filter((l) => l.id !== id);
        persistListsRemote(next);
        return next;
      });
      if (activeListId === id) setActiveListId('all');
    },
    [activeListId, persistListsRemote]
  );

  const handleToggleListMembership = useCallback(
    (listId, symbol) => {
      setLists((prev) => {
        const next = prev.map((l) => {
          if (l.id !== listId) return l;
          const curr = new Set(l.symbols || []);
          if (curr.has(symbol)) curr.delete(symbol);
          else curr.add(symbol);
          return { ...l, symbols: Array.from(curr) };
        });
        persistListsRemote(next);
        return next;
      });
    },
    [persistListsRemote]
  );

  const handleRemoveFromActiveList = useCallback(
    (symbol) => {
      if (!activeList || activeList.id === 'all') return;
      handleToggleListMembership(activeList.id, symbol);
      showInlineNotice({
        message: `Removed ${symbol} from ${activeList.name} (still in All Stocks).`,
        canUndo: true,
        symbol,
        listId: activeList.id
      });
    },
    [activeList, handleToggleListMembership, showInlineNotice]
  );

  const handleRemoveStock = useCallback(
    (symbol) => {
      const s = savedStockMap.get(symbol);
      toggleBookmark(symbol);
      appendWatchlistHistory({
        symbol,
        name: s?.name || symbol,
        action: 'removed'
      });
      showInlineNotice({
        message: `Removed ${s?.name || symbol} from watchlist.`,
        canUndo: true,
        symbol,
        listId: null
      });
    },
    [savedStockMap, toggleBookmark, showInlineNotice]
  );

  const handleUndoNotice = useCallback(() => {
    if (!inlineNotice?.symbol) return;
    if (inlineNotice.listId) {
      handleToggleListMembership(inlineNotice.listId, inlineNotice.symbol);
    } else {
      addBookmarks([inlineNotice.symbol], { silent: true });
    }
    setInlineNotice(null);
  }, [inlineNotice, handleToggleListMembership, addBookmarks]);

  const getExistingSymbolsForList = useCallback(
    (listId) => {
      if (!listId || listId === 'all') {
        return Array.from(bookmarks);
      }
      const target = lists.find((l) => l.id === listId);
      if (!target) return Array.from(bookmarks);
      return getStocksForList(target).map((s) => s.symbol);
    },
    [bookmarks, lists, getStocksForList]
  );

  const handleConfirmAddStocks = useCallback(
    (symbols = [], targetListId = 'all') => {
      if (!symbols.length) return;

      addBookmarks(symbols, { silent: true });

      if (targetListId && targetListId !== 'all') {
        setLists((prev) => {
          const next = prev.map((l) => {
            if (l.id !== targetListId) return l;
            const merged = new Set([...(l.symbols || []), ...symbols]);
            return { ...l, symbols: Array.from(merged) };
          });
          saveWatchlistLists(next);
          return next;
        });
      }

      const targetName =
        lists.find((l) => l.id === targetListId)?.name || 'All Stocks';

      toast.success({
        title: 'Added to watchlist',
        description: `Added ${symbols.length} ${symbols.length === 1 ? 'stock' : 'stocks'} to ${targetName}.`,
        duration: 4000
      });
    },
    [addBookmarks, lists]
  );

  const handleSavePlan = useCallback(
    (symbol, nextPlan) => {
      const s = savedStockMap.get(symbol);
      setPlans((prev) => {
        const next = { ...prev, [symbol]: nextPlan };
        saveWatchlistPlans(next);
        return next;
      });
      if (user) {
        fetch('/api/watchlist/plan', {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stockId: s?.stockId || `NSE:${symbol}`, plan: nextPlan })
        }).catch(() => {});
      }
      appendWatchlistHistory({
        symbol,
        name: s?.name || symbol,
        action: 'plan_updated'
      });
    },
    [savedStockMap, user]
  );

  if (!user) {
    return (
      <div className="space-y-6">
        <WatchlistHeader totalCount={0} positiveCount={0} negativeCount={0} nearEntryCount={0} />
        <Card>
          <CardContent className="py-12 px-6 text-center flex flex-col items-center space-y-3">
            <h2 className="text-[19px] font-normal text-ink">
              Your personal market desk awaits.
            </h2>
            <p className="max-w-md text-[13px] text-ink-secondary leading-relaxed">
              Sign in to unlock your Watchlist — curate high-conviction setups, save private research notes, and keep your shortlist synced everywhere.
            </p>
            <Button variant="primary" size="md" onClick={() => setAuthModalOpen(true)} className="mt-2">
              Sign In to Unlock Watchlist
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* SECTION 01: Header & Overview */}
      <WatchlistHeader
        totalCount={overview.total}
        positiveCount={overview.positive}
        negativeCount={overview.negative}
        nearEntryCount={overview.nearEntry}
      />

      {savedStocks.length === 0 ? (
        <WatchlistEmptyState
          onDiscover={() => switchTab('all')}
          onAddStocks={() => setAddModalOpen(true)}
        />
      ) : (
        <>
          {/* SECTION 02: Main Watchlist Listing (first component with integrated Category Tabs) */}
          <WatchlistStockList
            stocks={visibleStocks}
            plans={plans}
            period={period}
            onChangePeriod={setPeriod}
            onOpenAddStocks={() => setAddModalOpen(true)}
            inlineNotice={inlineNotice}
            onUndoNotice={handleUndoNotice}
            onDismissNotice={() => setInlineNotice(null)}
            categoryTabs={
              <WatchlistCategoryTabs
                lists={lists}
                activeListId={activeListId}
                onSelectList={setActiveListId}
                getListCount={(list) => getStocksForList(list).length}
                onCreateList={handleCreateList}
                onRenameList={handleRenameList}
                onDeleteList={handleDeleteList}
              />
            }
            compareMode={false}
            compareSymbols={new Set()}
            onToggleCompare={() => {}}
            onSelectStock={openStockDetail}
            onOpenPlan={(s) => setPlanStock(s)}
            onRemoveStock={handleRemoveStock}
            activeListIsCustom={Boolean(activeList && activeList.id !== 'all' && !activeList.defaultGroup)}
            onRemoveFromList={handleRemoveFromActiveList}
          />

          {/* SECTION 03: Next-Day Outlook (immediately after Watchlist) */}
          <WatchlistPredictions
            stocks={savedStocks}
            onSelectStock={openStockDetail}
          />

          {/* SECTION 04: Watchlist Intelligence */}
          <WatchlistIntelligence
            observations={observations}
            onSelectStock={openStockDetail}
          />

          {/* SECTION 05: Watchlist News */}
          <WatchlistNews
            news={newsState.items}
            loading={newsState.loading}
            onSelectStock={openStockDetail}
            stockMap={savedStockMap}
          />
        </>
      )}

      {/* Multi-Stock Addition Modal */}
      <AddStocksModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        allStocks={allStocks}
        lists={lists}
        activeListId={activeListId}
        getExistingSymbolsForList={getExistingSymbolsForList}
        onConfirmAdd={handleConfirmAddStocks}
      />

      {/* Research & List Membership Dialog */}
      <EntryPlanDialog
        open={Boolean(planStock)}
        onOpenChange={(v) => {
          if (!v) setPlanStock(null);
        }}
        stock={planStock}
        plan={planStock ? plans[planStock.symbol] : null}
        lists={lists}
        onSavePlan={handleSavePlan}
        onToggleListMembership={handleToggleListMembership}
      />
    </div>
  );
}
