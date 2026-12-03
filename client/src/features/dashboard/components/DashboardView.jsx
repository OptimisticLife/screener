import React, { useMemo, useState } from 'react';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { filterByUniverse } from '../utils/intelligence.js';
import { MarketOverview } from './MarketOverview.jsx';
import { OpportunitiesSection } from './OpportunitiesSection.jsx';
import { MarketMovers } from './MarketMovers.jsx';
import { TopMarketNews } from './TopMarketNews.jsx';
import { SectorPerformance } from './SectorPerformance.jsx';
import { MarketBreadth } from './MarketBreadth.jsx';
import { MarketExtremes } from './MarketExtremes.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';

const INDEX_LABELS = {
  NIFTY_500: 'NIFTY 500',
  NIFTY_200: 'NIFTY 200',
  NIFTY_100: 'NIFTY 100',
  NIFTY_50: 'NIFTY 50'
};

export function DashboardView() {
  const { allStocks, loading, openStockDetail } = useScreener();
  const [selectedIndex, setSelectedIndex] = useState('NIFTY_500');

  const universeStocks = useMemo(
    () => filterByUniverse(allStocks, selectedIndex),
    [allStocks, selectedIndex]
  );

  if (loading && allStocks.length === 0) {
    return (
      <div className="space-y-5">
        <Skeleton height={310} />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton height={280} />
          <Skeleton height={280} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="ds-title">Market Intelligence</h1>
          <p className="ds-subtitle mt-1.5">
            {INDEX_LABELS[selectedIndex]} universe · Curated setups, movers & catalysts
          </p>
        </div>
      </div>

      {/* 1. Market Overview */}
      <MarketOverview
        selectedIndex={selectedIndex}
        onSelectIndex={setSelectedIndex}
      />

      {/* 2. Opportunities & 3. Market Movers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <OpportunitiesSection
            stocks={universeStocks}
            onSelectStock={openStockDetail}
          />
        </div>
        <div className="lg:col-span-5">
          <MarketMovers
            stocks={universeStocks}
            onSelectStock={openStockDetail}
          />
        </div>
      </div>

      {/* 4. Top Market News & 5. Sector Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TopMarketNews
            stocks={allStocks}
            onSelectStock={openStockDetail}
          />
        </div>
        <div className="lg:col-span-5">
          <SectorPerformance
            stocks={universeStocks}
            onSelectStock={openStockDetail}
          />
        </div>
      </div>

      {/* 6. Market Breadth & 7. 52-Week Highs and Lows */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MarketBreadth
            stocks={universeStocks}
            indexLabel={INDEX_LABELS[selectedIndex]}
          />
        </div>
        <div className="lg:col-span-7">
          <MarketExtremes
            stocks={universeStocks}
            onSelectStock={openStockDetail}
          />
        </div>
      </div>
    </div>
  );
}
