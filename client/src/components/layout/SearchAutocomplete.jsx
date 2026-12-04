import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import { fmt, fmtPrice } from '../../utils/formatters.js';
import Icon from '../common/Icon.jsx';
import { StockLogo } from '../../features/dashboard/components/StockLogo.jsx';

export function SearchAutocomplete({
  onSelectStock,
  placeholder = 'Search stock (e.g. Reliance, Tata)...',
  autoFocus = false,
  inlineResults = false
}) {
  const { allStocks, searchQuery, setSearchQuery, openStockDetail } = useScreener();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef(null);

  // Filter and score matching stocks
  const matches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];

    const qClean = q.replace(/[\s\-_]+/g, '');
    const scored = [];

    (allStocks || []).forEach((s) => {
      const sym = (s.symbol || '').toLowerCase();
      const name = (s.name || '').toLowerCase();
      const symClean = sym.replace(/[\s\-_]+/g, '');

      let score = 0;
      if (sym === q) score = 100;
      else if (sym.startsWith(q)) score = 80;
      else if (symClean.startsWith(qClean)) score = 75;
      else if (sym.includes(q)) score = 60;
      else if (name.startsWith(q)) score = 50;
      else if (name.includes(q)) score = 30;

      if (score > 0) {
        scored.push({ stock: s, score });
      }
    });

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.stock.mcap || 0) - (a.stock.mcap || 0);
    });

    return scored.slice(0, 10).map((x) => x.stock);
  }, [allStocks, searchQuery]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (stock) => {
    setIsOpen(false);
    setSearchQuery('');
    if (onSelectStock) {
      onSelectStock(stock);
    } else {
      openStockDetail(stock);
    }
  };

  const handleKeyDown = (e) => {
    if (!isOpen || matches.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < matches.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : matches.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < matches.length) {
        handleSelect(matches[activeIndex]);
      } else if (matches.length > 0) {
        handleSelect(matches[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const trimmedQuery = searchQuery.trim();

  const renderMatchRows = () => {
    if (matches.length === 0) {
      return (
        <div className="py-8 text-center text-[13px] font-normal text-ink-secondary">
          No stocks match &ldquo;{searchQuery}&rdquo;
        </div>
      );
    }

    return matches.map((s, idx) => {
      const p = s.indicators?.latestClose || s.price || 0;
      const chg = s.indicators?.dailyChangePercent != null ? s.indicators.dailyChangePercent : 0;
      const isBreakout = s.setup?.type === 'breakout' || s._breakout;
      const isReversal = s.setup?.type === 'reversal' || s._reversal;

      return (
        <button
          key={s.symbol}
          type="button"
          onClick={() => handleSelect(s)}
          className={`w-full flex items-center justify-between gap-3 px-2.5 py-2.5 text-left rounded-xl transition-colors cursor-pointer ${
            idx === activeIndex ? 'bg-subtle/80' : 'hover:bg-subtle/50 active:bg-subtle'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <StockLogo symbol={s.symbol} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="ds-num text-[14px] font-normal text-ink truncate">{s.symbol}</span>
                {isBreakout && (
                  <span className="shrink-0 rounded-full bg-bull-soft px-1.5 py-0.5 text-[10px] font-normal text-bull">
                    Breakout
                  </span>
                )}
                {isReversal && (
                  <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-0.5 text-[10px] font-normal text-accent">
                    Reversal
                  </span>
                )}
              </div>
              <div className="text-[12px] font-normal text-ink-secondary truncate">
                {s.name || s.symbol}
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right ds-num">
            <div className="text-[13.5px] font-normal text-ink">₹{fmtPrice(p)}</div>
            <div className={`text-[11.5px] font-normal ${chg >= 0 ? 'text-bull' : 'text-bear'}`}>
              {chg >= 0 ? '+' : ''}{fmt(chg)}%
            </div>
          </div>
        </button>
      );
    });
  };

  if (inlineResults) {
    return (
      <div ref={wrapperRef} className="flex flex-col min-h-0">
        {/* Full-width pill search input */}
        <div className="flex items-center h-11 rounded-full border border-[rgba(24,17,16,0.12)] bg-surface px-3.5 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/15 transition-all">
          <Icon name="search" className="text-ink-muted shrink-0 mr-2" size={15} />
          <input
            type="text"
            className="w-full min-w-0 bg-transparent text-[14px] font-normal text-ink placeholder:text-ink-muted focus:outline-none"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => {
              if (trimmedQuery.length >= 2) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            autoFocus={autoFocus}
            autoComplete="off"
            spellCheck="false"
          />
          {searchQuery && (
            <button
              type="button"
              className="ml-1.5 shrink-0 rounded-full p-1 text-ink-muted hover:text-ink hover:bg-subtle/70 transition-colors cursor-pointer"
              onClick={() => {
                setSearchQuery('');
                setIsOpen(false);
              }}
              aria-label="Clear search"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>

        {/* Info strip before typing */}
        {trimmedQuery.length < 2 ? (
          <div className="mt-3.5 flex items-center gap-3 rounded-2xl border border-[rgba(24,17,16,0.08)] bg-subtle/45 px-3.5 py-3">
            <div className="h-9 w-9 rounded-full bg-surface border border-[rgba(24,17,16,0.08)] flex items-center justify-center shrink-0 text-accent">
              <Icon name="trending-up" size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-normal text-ink">Quick Nifty 500 Lookup</div>
              <div className="text-[12px] font-normal text-ink-secondary">
                Type 2+ characters by symbol or company name
              </div>
            </div>
          </div>
        ) : (
          <div className="ds-thin-scroll mt-3 max-h-[48vh] overflow-y-auto pr-2.5 divide-y divide-[rgba(24,17,16,0.06)]">
            {renderMatchRows()}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="header-search-wrap" ref={wrapperRef} style={{ position: 'relative' }}>
      <Icon name="search" className="header-search-icon" size={14} />
      <input
        type="text"
        className="header-search-input"
        placeholder={placeholder}
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => {
          if (trimmedQuery.length >= 2) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        autoFocus={autoFocus}
        autoComplete="off"
        spellCheck="false"
      />

      {searchQuery && (
        <button
          type="button"
          className="header-search-clear"
          style={{ display: 'inline-flex', alignItems: 'center' }}
          onClick={() => {
            setSearchQuery('');
            setIsOpen(false);
          }}
          title="Clear search"
        >
          <Icon name="x" size={13} />
        </button>
      )}

      {/* Suggestions Dropdown (desktop — detached pill + spacious rounded card) */}
      {isOpen && trimmedQuery.length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 min-w-[370px] rounded-[22px] border border-[rgba(24,17,16,0.08)] bg-surface p-3 shadow-[0_20px_50px_rgba(24,17,16,0.12)]">
          {matches.length > 0 && (
            <div className="flex items-center justify-between gap-2 px-2.5 pb-2 text-[12px] font-normal text-ink-secondary">
              <span>Matching stocks ({matches.length})</span>
              <span className="text-[11px] text-ink-muted shrink-0">↑↓ · Enter</span>
            </div>
          )}
          <div className="ds-thin-scroll max-h-[360px] overflow-y-auto pr-2 space-y-0.5">
            {renderMatchRows()}
          </div>
        </div>
      )}
    </div>
  );
}
