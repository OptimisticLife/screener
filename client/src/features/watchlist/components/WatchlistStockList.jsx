import React from 'react';
import { Plus, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { PeriodSelector } from '../../dashboard/components/PeriodSelector.jsx';
import { WatchlistStockRow } from './WatchlistStockRow.jsx';

const WATCHLIST_PERIODS = ['1D', '5D', '1M', '3M', '6M', '1Y'];

export function WatchlistStockList({
  stocks = [],
  plans = {},
  period,
  onChangePeriod,
  categoryTabs = null,
  onOpenAddStocks,
  inlineNotice = null,
  onUndoNotice,
  onDismissNotice,
  onSelectStock,
  onOpenPlan,
  onRemoveStock,
  activeListIsCustom,
  onRemoveFromList
}) {
  return (
    <Card>
      <CardHeader className="flex-col gap-4 border-b border-[rgba(24,17,16,0.06)] px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex w-full flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-baseline gap-2.5">
              <CardTitle>My Stocks</CardTitle>
              <span className="ds-num text-[12px] text-ink-muted">
                {stocks.length} {stocks.length === 1 ? 'stock' : 'stocks'}
              </span>
            </div>
            <p className="mt-1 text-[13px] font-normal text-ink-secondary">
              Monitor performance and track your shortlisted stocks.
            </p>
          </div>

          {/* Right Controls: + Add Stocks, Category Selector + Manage Lists + Interval Selector */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:flex-wrap">
            <div className="flex flex-wrap items-center gap-2">
              {categoryTabs}

              {onOpenAddStocks && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={onOpenAddStocks}
                  className="h-9 gap-1.5 px-3.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Stocks</span>
                </Button>
              )}
            </div>

            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <PeriodSelector
                value={period}
                onChange={onChangePeriod}
                periods={WATCHLIST_PERIODS}
              />
            </div>
          </div>
        </div>

        {/* Subtle status indicator legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-normal text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-bull" />
            <span>Breakout / Entry Ready</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            <span>Dip Reversal / Near Entry</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-ink-muted/45" />
            <span>Monitoring</span>
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {inlineNotice && (
          <div className="flex items-center justify-between gap-3 border-b border-[rgba(24,17,16,0.06)] bg-subtle/45 px-5 py-2.5 text-[12.5px] text-ink-secondary sm:px-6">
            <span className="truncate">{inlineNotice.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {inlineNotice.canUndo && onUndoNotice && (
                <button
                  type="button"
                  onClick={onUndoNotice}
                  className="text-accent hover:underline font-normal cursor-pointer"
                >
                  Undo
                </button>
              )}
              {onDismissNotice && (
                <button
                  type="button"
                  onClick={onDismissNotice}
                  aria-label="Dismiss message"
                  className="text-ink-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {stocks.length === 0 ? (
          <div className="px-6 py-12 text-center text-[13px] font-normal text-ink-secondary">
            No stocks assigned to this watchlist category yet.
          </div>
        ) : (
          <>
            {/* Desktop Table Header (48-52px height) */}
            <div className="hidden md:grid md:grid-cols-12 md:items-center md:gap-4 h-12 border-b border-[rgba(24,17,16,0.06)] px-6 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
              <div className="col-span-4">Stock</div>
              <div className="col-span-2 text-center">Trend</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-right">Change ({period})</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            <div className="divide-y divide-[rgba(24,17,16,0.06)]">
              {stocks.map((stock) => (
                <WatchlistStockRow
                  key={stock.symbol}
                  stock={stock}
                  period={period}
                  plan={plans[stock.symbol]}
                  onSelectStock={onSelectStock}
                  onOpenPlan={onOpenPlan}
                  onRemove={onRemoveStock}
                  activeListIsCustom={activeListIsCustom}
                  onRemoveFromList={onRemoveFromList}
                />
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
