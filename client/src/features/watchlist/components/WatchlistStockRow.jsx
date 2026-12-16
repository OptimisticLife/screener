import React, { useState } from 'react';
import { ClipboardList, MoreHorizontal, Trash2 } from 'lucide-react';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { StockSparkline } from '../../dashboard/components/StockSparkline.jsx';
import { getReturnForPeriod, getSparklineData } from '../../dashboard/utils/intelligence.js';
import { fmt, fmtPrice } from '../../../utils/formatters.js';
import { getEntryStatus } from '../utils/watchlistStore.js';

export function WatchlistStockRow({
  stock,
  period,
  plan,
  onSelectStock,
  onOpenPlan,
  onRemove,
  activeListIsCustom,
  onRemoveFromList
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const ind = stock.indicators || {};
  const setup = stock.setup || {};
  const price = Number(stock.price ?? ind.latestClose ?? setup.entry ?? 0);
  const ret = getReturnForPeriod(stock, period);
  const isPos = ret >= 0;
  const sparkData = getSparklineData(stock, period);
  const entryStatus = getEntryStatus(price, plan);

  let dotColor = 'bg-ink-muted/45';
  let dotTitle = 'Monitoring';
  if (entryStatus?.state === 'crossed') {
    dotColor = 'bg-bull';
    dotTitle = entryStatus.label;
  } else if (entryStatus?.state === 'approaching') {
    dotColor = 'bg-accent';
    dotTitle = entryStatus.label;
  } else if (setup.type === 'breakout' || stock._breakout) {
    dotColor = 'bg-bull';
    dotTitle = 'Breakout';
  } else if (setup.type === 'reversal' || stock._reversal) {
    dotColor = 'bg-accent';
    dotTitle = 'Dip Reversal';
  }

  const handleRemove = () => {
    if (activeListIsCustom) onRemoveFromList(stock.symbol);
    else onRemove(stock.symbol);
  };

  return (
    <div className="transition-colors hover:bg-subtle/35">
      {/* Desktop Row: 76-84px height, crisp 12-col alignment */}
      <div className="hidden md:grid md:grid-cols-12 md:items-center md:gap-4 min-h-[78px] px-6 py-3">
        {/* 1. Stock (Logo + Symbol + Status Dot + Company Name) */}
        <div className="col-span-4 min-w-0">
          <button
            type="button"
            onClick={() => onSelectStock(stock)}
            className="flex items-center gap-3.5 min-w-0 w-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 rounded-xl"
          >
            <StockLogo symbol={stock.symbol} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="ds-num text-[14px] font-normal text-ink truncate">
                  {stock.symbol}
                </span>
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${dotColor}`}
                  title={dotTitle}
                  aria-label={dotTitle}
                />
              </div>
              <div className="mt-0.5 text-[12px] font-normal text-ink-secondary truncate">
                {stock.name || stock.symbol}
              </div>
            </div>
          </button>
        </div>

        {/* 2. Trend (Compact Sparkline) */}
        <div className="col-span-2 flex justify-center">
          <StockSparkline data={sparkData} positive={isPos} width={72} height={26} />
        </div>

        {/* 3. Price */}
        <div className="col-span-2 text-right ds-num text-[14px] font-normal text-ink">
          ₹{fmtPrice(price)}
        </div>

        {/* 4. Change ({period}) */}
        <div className={`col-span-2 text-right ds-num text-[13.5px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
          {isPos ? '+' : ''}{fmt(ret)}%
        </div>

        {/* 5. Actions: ONLY Research Planner & Remove */}
        <div className="col-span-2 flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onOpenPlan(stock)}
            title="Research Planner"
            aria-label={`Open research planner for ${stock.symbol}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle/70 hover:text-ink transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          >
            <ClipboardList className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleRemove}
            title={activeListIsCustom ? 'Remove from this category' : 'Remove from Watchlist'}
            aria-label={`Remove ${stock.symbol}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-[#c44536]/10 hover:text-bear transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Row */}
      <div className="relative md:hidden px-5 py-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectStock(stock)}
          className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
        >
          <StockLogo symbol={stock.symbol} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="ds-num text-[14.5px] font-normal text-ink truncate">
                {stock.symbol}
              </span>
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${dotColor}`}
                title={dotTitle}
                aria-label={dotTitle}
              />
            </div>
            <div className="mt-0.5 text-[12px] font-normal text-ink-secondary truncate">
              {stock.name || stock.symbol}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block">
            <StockSparkline data={sparkData} positive={isPos} width={48} height={22} />
          </div>

          <div className="text-right ds-num">
            <div className="text-[13.5px] font-normal text-ink">₹{fmtPrice(price)}</div>
            <div className={`text-[11.5px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
              {isPos ? '+' : ''}{fmt(ret)}%
            </div>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={`More actions for ${stock.symbol}`}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-subtle/70 hover:text-ink transition-colors cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {mobileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-full mt-1 z-40 w-44 rounded-xl border border-[rgba(24,17,16,0.09)] bg-surface p-1 shadow-[0_12px_28px_rgba(24,17,16,0.12)]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenPlan(stock);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-normal text-ink hover:bg-subtle/60 cursor-pointer"
                  >
                    <ClipboardList className="h-3.5 w-3.5 text-ink-secondary" />
                    <span>Research Planner</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleRemove();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[12.5px] font-normal text-bear hover:bg-[#c44536]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{activeListIsCustom ? 'Remove from list' : 'Remove'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
