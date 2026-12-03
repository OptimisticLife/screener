import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Badge } from '../../../components/ui/badge.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';

export function StockNews({ news = [], loading = false, catalyst }) {
  return (
    <Card className="h-full">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Company News & Events</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Stock-specific headlines and corporate catalysts
          </p>
        </div>
        {catalyst?.hasAdverseCatalyst && (
          <Badge tone="bear">Adverse Catalyst</Badge>
        )}
      </CardHeader>

      <CardContent className="pt-2">
        {loading ? (
          <div className="space-y-3 py-3">
            <Skeleton height={52} />
            <Skeleton height={52} />
            <Skeleton height={52} />
          </div>
        ) : news.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            No recent company-specific headlines found.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {news.slice(0, 6).map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-3.5 transition-colors hover:bg-subtle/35 px-2 -mx-2 rounded-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <Badge tone="neutral">{item.category || 'Market'}</Badge>
                    <span>{item.source || 'News'}</span>
                    <span>·</span>
                    <span>{item.timeAgo || 'Recent'}</span>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                </div>

                <p className="mt-1.5 text-[15px] leading-snug text-ink">
                  {item.title}
                </p>
              </a>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
