import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { fetchMarketNews } from '../../../services/api.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt } from '../../../utils/formatters.js';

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

  const handleOpenStock = (symbol) => {
    const found = stocks.find((s) => s.symbol === symbol);
    if (found) onSelectStock(found);
  };

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Top Market News</CardTitle>
          <p className="mt-1 text-[13px] font-normal text-ink-secondary">
            Stock-specific catalysts for notable Nifty 500 movers
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {loading ? (
          <div className="space-y-3 py-3">
            <Skeleton height={54} />
            <Skeleton height={54} />
            <Skeleton height={54} />
          </div>
        ) : items.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            No stock-specific catalyst headlines available right now.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {items.map((item, idx) => {
              const isPos = (item.changePercent ?? 0) >= 0;
              return (
                <div key={`${item.symbol}-${idx}`} className="py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenStock(item.symbol)}
                      className="flex items-center gap-2.5 text-left hover:underline cursor-pointer"
                    >
                      <span className="text-[13px] font-normal text-ink">
                        {item.name || item.symbol}
                      </span>
                      {item.changePercent != null && (
                        <span className={`ds-num text-[13px] font-normal ${isPos ? 'text-bull' : 'text-bear'}`}>
                          {isPos ? '+' : ''}{fmt(item.changePercent)}%
                        </span>
                      )}
                    </button>

                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink-muted hover:text-ink"
                      aria-label="Open article"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <p className="mt-1.5 text-[15px] font-normal leading-snug text-ink">
                    {item.headline}
                  </p>

                  <div className="mt-1.5 flex items-center gap-2 text-[12px] font-normal text-ink-muted">
                    <span>{item.timeAgo || 'Recent'}</span>
                    <span>·</span>
                    <span>{item.category || item.source || 'Market'}</span>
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
