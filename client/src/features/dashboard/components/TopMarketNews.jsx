import React, { useEffect, useMemo, useState } from 'react';
import { fetchMarketNews } from '../../../services/api.js';
import { NewsListCard } from '../../../components/common/NewsListCard.jsx';

export function TopMarketNews({ stocks = [], onSelectStock }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchMarketNews()
      .then((res) => {
        if (active) {
          setItems(res?.items || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const normalized = useMemo(
    () =>
      items.map((item) => ({
        title: item.headline,
        link: item.link,
        source: item.source || item.category || 'Market',
        timeAgo: item.timeAgo || 'Recent',
        category: item.category,
        symbol: item.symbol,
        stockName: item.name || item.symbol,
        changePercent: item.changePercent
      })),
    [items]
  );

  const handleOpenStock = (symbol) => {
    const found = stocks.find((s) => s.symbol === symbol);
    if (found) onSelectStock(found);
  };

  return (
    <NewsListCard
      title="Top Market News"
      subtitle="Stock-specific catalysts for notable Nifty 500 movers"
      items={normalized}
      loading={loading}
      emptyMessage="No stock-specific catalyst headlines available right now."
      onSelectSymbol={handleOpenStock}
    />
  );
}
