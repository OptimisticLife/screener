import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import { fmt, fmtPrice } from '../../utils/formatters.js';
import Icon from '../common/Icon.jsx';

export function SearchAutocomplete({ onSelectStock, placeholder = 'Search stock (e.g. Reliance, Tata)...' }) {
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
          if (searchQuery.trim().length >= 2) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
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

      {/* Floating Suggestions Dropdown */}
      {isOpen && searchQuery.trim().length >= 2 && (
        <div className="stock-autocomplete-dropdown open" style={{ display: 'block' }}>
          {matches.length === 0 ? (
            <div className="autocomplete-no-match">No stocks match "{searchQuery}"</div>
          ) : (
            <>
              <div className="autocomplete-header">
                <span>Matching Stocks ({matches.length})</span>
                <span style={{ fontSize: '0.58rem', color: 'var(--text-tertiary)' }}>↑↓ to navigate, Enter to select</span>
              </div>
              {matches.map((s, idx) => {
                const p = s.indicators?.latestClose || s.price || 0;
                const chg = s.indicators?.dailyChangePercent != null ? s.indicators.dailyChangePercent : 0;
                const isBreakout = s.setup?.type === 'breakout' || s._breakout;
                const isReversal = s.setup?.type === 'reversal' || s._reversal;

                return (
                  <div
                    key={s.symbol}
                    className={`autocomplete-item ${idx === activeIndex ? 'active' : ''}`}
                    onClick={() => handleSelect(s)}
                  >
                    <div className="ac-left">
                      <div className="ac-sym-row">
                        <span className="ac-sym">{s.symbol}</span>
                        <span className="ac-sector">{s.sector || 'General'}</span>
                        {isBreakout && <span className="ac-badge ac-badge-breakout">Breakout</span>}
                        {isReversal && <span className="ac-badge ac-badge-reversal">Reversal</span>}
                      </div>
                      <div className="ac-name">{s.name || s.symbol}</div>
                    </div>
                    <div className="ac-right">
                      <div className="ac-price">₹{fmtPrice(p)}</div>
                      <div className={`ac-chg ${chg >= 0 ? 'text-green' : 'text-red'}`}>
                        {chg >= 0 ? '+' : ''}{fmt(chg)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}
