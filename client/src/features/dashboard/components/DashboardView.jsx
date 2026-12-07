import React, { useMemo, useState } from 'react';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { filterByUniverse } from '../utils/intelligence.js';
import { MarketOverview } from './MarketOverview.jsx';
import { OpportunitiesSection } from './OpportunitiesSection.jsx';
import { MarketMovers } from './MarketMovers.jsx';
import { TopMarketNews } from './TopMarketNews.jsx';
import { SectorPerformance } from './SectorPerformance.jsx';
import { MarketBreadth } from './MarketBreadth.jsx';
import { DashboardSkeleton } from '../../../components/common/PageSkeletons.jsx';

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
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="ds-title">Market Intelligence</h1>
          <p className="ds-subtitle mt-1">
            {INDEX_LABELS[selectedIndex]} universe · Curated setups, movers &amp; catalysts
          </p>
        </div>
      </div>

      {/* 1. Hero Bento Row: Market Overview Chart + Market Breadth */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MarketOverview
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
          />
        </div>
        <div className="lg:col-span-4">
          <MarketBreadth
            stocks={universeStocks}
            indexLabel={INDEX_LABELS[selectedIndex]}
          />
        </div>
      </div>

      {/* 2. Opportunities & Market Movers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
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

      {/* 3. Top Market News & Sector Performance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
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
    </div>
  );
}
