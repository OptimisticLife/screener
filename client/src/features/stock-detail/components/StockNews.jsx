import React, { useMemo } from 'react';
import { Badge } from '../../../components/ui/badge.jsx';
import { NewsListCard } from '../../../components/common/NewsListCard.jsx';

export function StockNews({ news = [], loading = false, catalyst }) {
  const normalized = useMemo(
    () =>
      news.slice(0, 6).map((item) => ({
        title: item.title,
        link: item.link,
        source: item.source || 'News',
        timeAgo: item.timeAgo || 'Recent',
        category: item.category || 'Market'
      })),
    [news]
  );

  return (
    <NewsListCard
      title="Company News & Events"
      subtitle="Stock-specific headlines and corporate catalysts"
      headerBadge={
        catalyst?.hasAdverseCatalyst ? (
          <Badge tone="bear">Adverse Catalyst</Badge>
        ) : null
      }
      items={normalized}
      loading={loading}
      emptyMessage="No recent company-specific headlines found."
    />
  );
}
