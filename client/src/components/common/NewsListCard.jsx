import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card.jsx';
import { Badge } from '../ui/badge.jsx';
import { Skeleton } from './UI.jsx';
import { fmt } from '../../utils/formatters.js';

/**
 * Unified, responsive News Card used identically across Dashboard,
 * Watchlist, Stock Detail, and Portfolio.
 *
 * Normalized item shape:
 * {
 *   title: string,
 *   link?: string,
 *   source?: string,
 *   timeAgo?: string,
 *   category?: string,
 *   symbol?: string,
 *   stockName?: string,
 *   changePercent?: number,
 *   sentiment?: 'positive' | 'negative' | 'neutral',
 *   summary?: string
 * }
 */
export function NewsListCard({
  title,
  subtitle,
  headerBadge = null,
  items = [],
  loading = false,
  emptyMessage = 'No recent headlines found.',
  onSelectSymbol,
  className = ''
}) {
  return (
    <Card className={`h-full ${className}`.trim()}>
      <CardHeader className="flex-row items-start justify-between gap-3 border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div className="min-w-0 flex-1">
          <CardTitle>{title}</CardTitle>
          {subtitle && (
            <p className="mt-1 text-[13px] leading-snug font-normal text-ink-secondary">
              {subtitle}
            </p>
          )}
        </div>
        {headerBadge && <div className="shrink-0">{headerBadge}</div>}
      </CardHeader>

      <CardContent className="pt-2">
        {loading ? (
          <div className="space-y-3 py-3">
            <Skeleton height={56} />
            <Skeleton height={56} />
            <Skeleton height={56} />
          </div>
        ) : items.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            {emptyMessage}
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {items.map((item, idx) => {
              const isPos = (item.changePercent ?? 0) >= 0;
              const sentimentTone =
                item.sentiment === 'positive'
                  ? 'bull'
                  : item.sentiment === 'negative'
                  ? 'bear'
                  : 'neutral';

              return (
                <div
                  key={`${item.symbol || 'news'}-${idx}-${(item.title || '').slice(0, 16)}`}
                  className="py-4 first:pt-2.5 last:pb-2"
                >
                  {/* Meta Top Row */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {(item.stockName || item.symbol) && (
                        <button
                          type="button"
                          onClick={() => onSelectSymbol && item.symbol && onSelectSymbol(item.symbol)}
                          disabled={!onSelectSymbol || !item.symbol}
                          className={`flex items-center gap-2 text-left min-w-0 ${
                            onSelectSymbol && item.symbol ? 'hover:text-accent cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <span className="ds-num rounded-full bg-subtle px-2.5 py-0.5 text-[11px] text-ink shrink-0">
                            {item.symbol || item.stockName}
                          </span>
                          {item.stockName && item.symbol && item.stockName !== item.symbol && (
                            <span className="text-[12.5px] text-ink-secondary truncate max-w-[170px]">
                              {item.stockName}
                            </span>
                          )}
                        </button>
                      )}

                      {item.changePercent != null && (
                        <span className={`ds-num text-[12.5px] font-normal shrink-0 ${isPos ? 'text-bull' : 'text-bear'}`}>
                          {isPos ? '+' : ''}{fmt(item.changePercent)}%
                        </span>
                      )}

                      {item.sentiment && (
                        <Badge tone={sentimentTone} className="capitalize shrink-0">
                          {item.sentiment}
                        </Badge>
                      )}

                      {item.category && !item.symbol && (
                        <Badge tone="neutral" className="shrink-0">
                          {item.category}
                        </Badge>
                      )}
                    </div>

                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read article: ${item.title}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Headline */}
                  {item.link ? (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block text-[14.5px] font-normal leading-snug text-ink hover:text-accent transition-colors line-clamp-2"
                    >
                      {item.title}
                    </a>
                  ) : (
                    <p className="mt-2 text-[14.5px] font-normal leading-snug text-ink line-clamp-2">
                      {item.title}
                    </p>
                  )}

                  {item.summary && (
                    <p className="mt-1 text-[12px] text-ink-secondary line-clamp-2">
                      {item.summary}
                    </p>
                  )}

                  {/* Footer Meta */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] font-normal text-ink-muted">
                    <span>{item.source || 'Market'}</span>
                    <span>·</span>
                    <span>{item.timeAgo || 'Recent'}</span>
                    {item.category && item.symbol && (
                      <>
                        <span>·</span>
                        <span>{item.category}</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
