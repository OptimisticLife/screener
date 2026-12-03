import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { StockLogo } from '../../dashboard/components/StockLogo.jsx';
import { cleanSector, fmt, fmtMktCap, fmtPrice } from '../../../utils/formatters.js';

export function PeerComparison({ stock, allStocks = [], onSelectStock }) {
  const sector = cleanSector(stock.sector || 'Other Sectors');

  const peers = useMemo(() => {
    return allStocks
      .filter((s) => s.symbol !== stock.symbol && cleanSector(s.sector || 'Other Sectors') === sector)
      .sort((a, b) => (b.marketCap || b.mcap || 0) - (a.marketCap || a.mcap || 0))
      .slice(0, 5);
  }, [allStocks, stock.symbol, sector]);

  return (
    <Card className="h-full">
      <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-4">
        <div>
          <CardTitle>Peer Comparison</CardTitle>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Top peers in {sector}
          </p>
        </div>
      </CardHeader>

      <CardContent className="pt-2">
        {peers.length === 0 ? (
          <div className="my-4 rounded-2xl bg-subtle/50 px-6 py-10 text-center text-[13px] text-ink-secondary">
            No sector peers available.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(24,17,16,0.06)]">
            {peers.map((peer) => {
              const p = peer.price ?? peer.indicators?.latestClose ?? 0;
              const chg = peer.changePercent ?? peer.indicators?.dailyChangePercent ?? 0;
              const isPos = chg >= 0;
              const mcap = peer.marketCap || peer.mcap || peer.indicators?.marketCap || 0;

              return (
                <button
                  key={peer.symbol}
                  type="button"
                  onClick={() => onSelectStock(peer)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-subtle/35 px-2 -mx-2 rounded-xl cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <StockLogo symbol={peer.symbol} />
                    <div className="min-w-0">
                      <div className="text-[15px] text-ink">{peer.symbol}</div>
                      <div className="truncate text-[12px] text-ink-secondary">
                        MCap {fmtMktCap(mcap, false)} · P/E {peer.pe ? fmt(peer.pe, 1) : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="ds-num text-[15px] text-ink">₹{fmtPrice(p)}</div>
                    <div className={`ds-num text-[13px] ${isPos ? 'text-bull' : 'text-bear'}`}>
                      {isPos ? '+' : ''}{fmt(chg)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
