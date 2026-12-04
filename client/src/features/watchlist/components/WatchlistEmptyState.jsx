import React from 'react';
import { Bookmark, Compass, Plus } from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';

export function WatchlistEmptyState({ onDiscover, onAddStocks }) {
  return (
    <Card>
      <CardContent className="py-12 px-6 text-center flex flex-col items-center">
        <div className="h-12 w-12 rounded-full bg-subtle flex items-center justify-center text-accent">
          <Bookmark className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-[18px] font-normal text-ink">
          Your watchlist is empty
        </h2>
        <p className="mt-1.5 max-w-md text-[13px] font-normal text-ink-secondary leading-relaxed">
          Save stocks from Market Intelligence, Opportunities, or any Stock Detail page to monitor price levels, set planned entries, and track company news in one workspace.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onAddStocks && (
            <Button variant="primary" size="md" onClick={onAddStocks} className="gap-1.5">
              <Plus className="h-4 w-4" />
              <span>Add Stocks</span>
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={onDiscover} className="gap-2">
            <Compass className="h-4 w-4" />
            <span>Explore Nifty 500 Stocks</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
