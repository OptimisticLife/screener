import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';

export function WatchlistNews({ news = [], loading = false, onSelectStock, stockMap }) {
  return (
    <Card>
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>News affecting your stocks</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Relevant developments from companies in your watchlist
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {loading ? (
          <div className="space-y-3 py-3">
            <Skeleton height={62} />
            <Skeleton height={62} />
            <Skeleton height={62} />
          </div>
        ) : news.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-ink-secondary">
            No recent company-specific headlines found for your saved stocks.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {news.map((item, idx) => {
              const s = stockMap.get(item.symbol);
              const tone =
                item.sentiment === 'positive'
                  ? 'bull'
                  : item.sentiment === 'negative'
                  ? 'bear'
                  : 'neutral';

              return (
                <div
                  key={`${item.symbol}-${idx}-${item.title?.slice(0, 20)}`}
                  className="py-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => s && onSelectStock(s)}
                        className="ds-num rounded-full bg-subtle px-2.5 py-0.5 text-[11px] text-ink hover:text-accent cursor-pointer"
                      >
                        {item.symbol}
                      </button>
                      {s?.name && (
                        <span className="text-[12px] text-ink-muted truncate max-w-[180px]">
                          {s.name}
                        </span>
                      )}
                      {item.sentiment && (
                        <Badge tone={tone} className="capitalize">
                          {item.sentiment}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11.5px] text-ink-muted">
                      {item.publisher && <span>{item.publisher}</span>}
                      {item.publishedAt && (
                        <>
                          <span>·</span>
                          <span>{item.publishedAt}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-normal text-ink leading-snug">
                        {item.title}
                      </div>
                      {item.summary && (
                        <p className="mt-1 text-[12px] text-ink-secondary line-clamp-2">
                          {item.summary}
                        </p>
                      )}
                    </div>

                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read article: ${item.title}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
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
