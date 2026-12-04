import React, { useEffect, useMemo, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Check, Search, X } from 'lucide-react';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { fmtPrice } from '../../../utils/formatters.js';

export function AddStocksModal({
  open,
  onOpenChange,
  allStocks = [],
  activeListId = 'all',
  getExistingSymbolsForList,
  onConfirmAdd
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(() => new Set());

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelected(new Set());
  }, [open]);

  const existingInTarget = useMemo(
    () => new Set(getExistingSymbolsForList ? getExistingSymbolsForList(activeListId) : []),
    [getExistingSymbolsForList, activeListId]
  );

  const trimmedQuery = query.trim().toLowerCase();

  const filteredStocks = useMemo(() => {
    if (!trimmedQuery) return [];

    const qClean = trimmedQuery.replace(/[\s\-_]+/g, '');
    const scored = [];

    for (const s of allStocks) {
      const sym = (s.symbol || '').toLowerCase();
      const name = (s.name || '').toLowerCase();
      const symClean = sym.replace(/[\s\-_]+/g, '');

      let score = 0;
      if (sym === trimmedQuery) score = 100;
      else if (sym.startsWith(trimmedQuery)) score = 80;
      else if (symClean.startsWith(qClean)) score = 75;
      else if (sym.includes(trimmedQuery)) score = 60;
      else if (name.startsWith(trimmedQuery)) score = 50;
      else if (name.includes(trimmedQuery)) score = 30;

      if (score > 0) scored.push({ stock: s, score });
    }

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (b.stock.mcap || 0) - (a.stock.mcap || 0);
    });

    return scored.slice(0, 40).map((x) => x.stock);
  }, [allStocks, trimmedQuery]);

  const selectableFiltered = useMemo(
    () => filteredStocks.filter((s) => !existingInTarget.has(s.symbol)),
    [filteredStocks, existingInTarget]
  );

  const allFilteredSelected =
    selectableFiltered.length > 0 &&
    selectableFiltered.every((s) => selected.has(s.symbol));

  const toggleSymbol = (sym) => {
    if (existingInTarget.has(sym)) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(sym)) next.delete(sym);
      else next.add(sym);
      return next;
    });
  };

  const handleToggleSelectAllFiltered = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        selectableFiltered.forEach((s) => next.delete(s.symbol));
      } else {
        selectableFiltered.forEach((s) => next.add(s.symbol));
      }
      return next;
    });
  };

  const selectedArray = Array.from(selected);

  const handleConfirm = () => {
    if (selectedArray.length === 0) return;
    onConfirmAdd(selectedArray, activeListId);
    onOpenChange(false);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgba(24,17,16,0.36)] backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          className="fixed inset-x-0 bottom-0 top-10 z-50 flex flex-col rounded-t-[24px] border border-[rgba(24,17,16,0.09)] bg-surface shadow-[0_24px_60px_rgba(24,17,16,0.18)] outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:h-[540px] sm:max-h-[85vh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[22px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[rgba(24,17,16,0.06)] px-5 py-4 shrink-0">
            <DialogPrimitive.Title className="text-[17px] font-normal text-ink">
              Add Stocks to Wishlist
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label="Close modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Search Input & Selected Chips */}
          <div className="border-b border-[rgba(24,17,16,0.06)] px-5 py-3.5 space-y-3 shrink-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by NSE symbol or company name..."
                className="w-full h-10 rounded-xl border border-[rgba(24,17,16,0.10)] bg-canvas pl-10 pr-8 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {selectedArray.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 max-h-[68px] overflow-y-auto">
                {selectedArray.slice(0, 8).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymbol(sym)}
                    className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2 py-0.5 text-[11.5px] ds-num text-ink hover:bg-subtle/70 cursor-pointer"
                  >
                    <span>{sym}</span>
                    <X className="h-3 w-3 text-ink-muted" />
                  </button>
                ))}
                {selectedArray.length > 8 && (
                  <span className="text-[11.5px] text-ink-muted">
                    +{selectedArray.length - 8} more
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(new Set())}
                  className="ml-auto text-[11.5px] text-accent hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {trimmedQuery && (
              <div className="flex items-center justify-between text-[11.5px] text-ink-muted">
                <span>
                  {filteredStocks.length} matching {filteredStocks.length === 1 ? 'stock' : 'stocks'}
                </span>
                {selectableFiltered.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllFiltered}
                    className="text-accent hover:underline cursor-pointer"
                  >
                    {allFilteredSelected
                      ? `Deselect filtered (${selectableFiltered.length})`
                      : `Select all (${selectableFiltered.length})`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Search Results */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[rgba(24,17,16,0.06)] px-3 py-1">
            {!trimmedQuery ? (
              <div className="py-12 px-4 text-center text-[13px] text-ink-secondary">
                Type a stock symbol or company name to search NIFTY 500 and select multiple stocks.
              </div>
            ) : filteredStocks.length === 0 ? (
              <div className="py-12 px-4 text-center text-[13px] text-ink-secondary">
                No stocks match &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filteredStocks.map((s) => {
                const alreadyAdded = existingInTarget.has(s.symbol);
                const isChecked = alreadyAdded || selected.has(s.symbol);
                const price = Number(s.price ?? s.indicators?.latestClose ?? 0);

                return (
                  <button
                    key={s.symbol}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => toggleSymbol(s.symbol)}
                    className={`w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-xl text-left transition-colors ${
                      alreadyAdded
                        ? 'opacity-55 cursor-default'
                        : 'hover:bg-subtle/45 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          alreadyAdded
                            ? 'border-[rgba(24,17,16,0.16)] bg-subtle text-ink-muted'
                            : isChecked
                            ? 'border-accent bg-accent text-white'
                            : 'border-[rgba(24,17,16,0.22)] bg-surface'
                        }`}
                      >
                        {isChecked && <Check className="h-3 w-3" />}
                      </span>

                      <StockLogo symbol={s.symbol} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="ds-num text-[13.5px] font-normal text-ink truncate">
                            {s.symbol}
                          </span>
                          {alreadyAdded && (
                            <span className="rounded-md bg-subtle px-1.5 py-0.5 text-[10px] text-ink-muted shrink-0">
                              Added
                            </span>
                          )}
                        </div>
                        <div className="text-[12px] font-normal text-ink-secondary truncate">
                          {s.name || s.symbol}
                        </div>
                      </div>
                    </div>

                    <div className="ds-num text-[13px] font-normal text-ink shrink-0">
                      ₹{fmtPrice(price)}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Sticky Bottom Confirmation */}
          <div className="border-t border-[rgba(24,17,16,0.07)] bg-surface px-5 py-3.5 pb-[calc(14px+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shrink-0 rounded-b-[22px]">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={selectedArray.length === 0}
              onClick={handleConfirm}
              className="rounded-xl"
            >
              {selectedArray.length === 0
                ? 'Select stocks to add'
                : `Add ${selectedArray.length} ${selectedArray.length === 1 ? 'Stock' : 'Stocks'} to Wishlist`}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
