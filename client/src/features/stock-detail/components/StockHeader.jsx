import React from 'react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { cleanSector, fmt, formatISTDate, fmtPrice } from '../../../utils/formatters.js';

function isNSEMarketOpen() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value || '';
  const wd = get('weekday');
  if (wd === 'Sat' || wd === 'Sun') return false;
  const mins = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
  return mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30;
}

export function StockHeader({
  stock,
  price,
  dayChg,
  lastUpdated,
  isBookmarked,
  onToggleBookmark,
  onBack
}) {
  const isPos = dayChg >= 0;
  const dayChgAmt = price * (dayChg / 100);
  const marketOpen = isNSEMarketOpen();
  const sector = cleanSector(stock.sector || 'General');

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#181110] via-[#271a17] to-[#4a251a] p-5 sm:p-7 text-[#faf6f0] shadow-[0_14px_34px_rgba(24,17,16,0.14)]">
      {/* Subtle warm radial accent */}
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#c88278]/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Top utility bar: Back (left) + Market status & Watchlist (right) */}
      <div className="relative flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to Dashboard"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/16 border border-white/12 px-3 py-1.5 text-xs font-normal text-[#faf6f0] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-normal ${
              marketOpen
                ? 'bg-emerald-400/15 border-emerald-400/30 text-emerald-200'
                : 'bg-white/10 border-white/15 text-[#faf6f0]/80'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                marketOpen ? 'bg-emerald-400' : 'bg-white/45'
              }`}
            />
            <span>{marketOpen ? 'Market Open' : 'Market Closed'}</span>
          </span>

          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-normal transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-[#c88278]/25 border-[#c88278]/50 text-[#faf6f0]'
                : 'bg-white/10 hover:bg-white/16 border-white/15 text-[#faf6f0]'
            }`}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              color={isBookmarked ? '#e8a89e' : 'currentColor'}
              fill={isBookmarked ? '#e8a89e' : 'none'}
            />
            <span>{isBookmarked ? 'In Watchlist' : 'Watchlist'}</span>
          </button>
        </div>
      </div>

      {/* Main identity, price & market cap */}
      <div className="relative mt-5 flex flex-col gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <StockLogo
            symbol={stock.symbol}
            className="h-11 w-11 shrink-0 rounded-full bg-white/12 border border-white/15 text-[#faf6f0] text-xs"
          />
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[28px] font-light tracking-[-0.02em] text-[#faf6f0] leading-tight truncate">
              {stock.name || stock.symbol}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#faf6f0]/70">
              <span className="ds-num text-[#faf6f0]/95">
                {stock.exchange || 'NSE'}: {stock.symbol}
              </span>
              <span>·</span>
              <span>{sector}</span>
              {lastUpdated && (
                <>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">{formatISTDate(lastUpdated)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3">
            <span className="ds-num text-[34px] sm:text-[42px] font-light tracking-[-0.03em] leading-none text-[#faf6f0]">
              ₹{fmtPrice(price)}
            </span>
            <span
              className={`ds-num inline-flex items-center rounded-full px-2.5 py-1 text-xs font-normal ${
                isPos
                  ? 'bg-emerald-400/15 text-emerald-200'
                  : 'bg-rose-400/15 text-rose-200'
              }`}
            >
              {isPos ? '+' : '-'}₹{fmt(Math.abs(dayChgAmt))} ({isPos ? '+' : ''}{fmt(dayChg)}%)
            </span>
          </div>

          {stock.mcap ? (
            <div className="text-right shrink-0">
              <div className="text-[10.5px] uppercase tracking-[0.08em] text-[#faf6f0]/55">
                Market Cap
              </div>
              <div className="ds-num mt-0.5 text-[15px] sm:text-[18px] font-light text-[#faf6f0]">
                ₹{fmt(stock.mcap, 0)} Cr
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
