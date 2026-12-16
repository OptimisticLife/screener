import React, { useMemo } from 'react';
import { NewsListCard } from '../../../components/common/NewsListCard.jsx';

export function WatchlistNews({ news = [], loading = false, onSelectStock, stockMap }) {
  const normalized = useMemo(
    () =>
      news.map((item) => {
        const s = stockMap?.get(item.symbol);
        return {
          title: item.title,
          link: item.link,
          source: item.publisher || item.source || 'News',
          timeAgo: item.publishedAt || item.timeAgo || 'Recent',
          symbol: item.symbol,
          stockName: s?.name || item.symbol,
          sentiment: item.sentiment,
          summary: item.summary
        };
      }),
    [news, stockMap]
  );

  const handleOpenStock = (symbol) => {
    const s = stockMap?.get(symbol);
    if (s && onSelectStock) onSelectStock(s);
  };

  return (
    <NewsListCard
      title="News affecting your stocks"
      subtitle="Relevant developments from companies in your watchlist"
      items={normalized}
      loading={loading}
      emptyMessage="No recent company-specific headlines found for your saved stocks."
      onSelectSymbol={handleOpenStock}
    />
  );
}
