import React from 'react';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { Button } from '../../../components/ui/button.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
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
    <div className="rounded-[20px] border border-[rgba(24,17,16,0.07)] bg-surface p-5 sm:p-6 shadow-[0_2px_12px_rgba(24,17,16,0.03)]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        {/* Left: Back + Logo + Identity */}
        <div className="flex items-start gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="Back to Dashboard"
            className="mt-0.5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <StockLogo symbol={stock.symbol} className="h-11 w-11 text-xs mt-0.5" />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] sm:text-[26px] font-light tracking-[-0.02em] text-ink leading-tight">
                {stock.name || stock.symbol}
              </h1>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
              <span className="ds-num text-ink">{stock.exchange || 'NSE'}: {stock.symbol}</span>
              <span className="text-ink-muted">·</span>
              <span>{sector}</span>
              <span className="text-ink-muted">·</span>
              <Badge tone={marketOpen ? 'bull' : 'neutral'}>
                {marketOpen ? 'Market Open' : 'Market Closed'}
              </Badge>
              {lastUpdated && (
                <>
                  <span className="text-ink-muted hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-ink-muted">{formatISTDate(lastUpdated)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Prominent Price + Watchlist */}
        <div className="flex items-end justify-between gap-4 sm:flex-col sm:items-end">
          <div className="sm:text-right">
            <div className="ds-num text-[34px] sm:text-[44px] font-light tracking-[-0.03em] leading-none text-ink">
              ₹{fmtPrice(price)}
            </div>
            <div className={`ds-num mt-2 text-[14px] sm:text-[15px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
              {isPos ? '+' : '-'}₹{fmt(Math.abs(dayChgAmt))} ({isPos ? '+' : ''}{fmt(dayChg)}%)
            </div>
          </div>

          <Button
            variant={isBookmarked ? 'secondary' : 'ghost'}
            size="sm"
            onClick={onToggleBookmark}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              color={isBookmarked ? '#8f4a32' : 'currentColor'}
              fill={isBookmarked ? '#8f4a32' : 'none'}
            />
            <span>{isBookmarked ? 'In Watchlist' : 'Watchlist'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
