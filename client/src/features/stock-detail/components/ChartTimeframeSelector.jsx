import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';

export const CHART_TIMEFRAMES = ['1D', '5D', '1M', '3M', '6M', '1Y', '5Y', 'All'];

export function ChartTimeframeSelector({ value, onChange }) {
  return (
    <div className="max-w-full overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <Tabs value={value} onValueChange={onChange}>
        <TabsList className="flex-nowrap w-max p-0.5">
          {CHART_TIMEFRAMES.map((tf) => (
            <TabsTrigger key={tf} value={tf} className="whitespace-nowrap px-2.5 py-1 text-[11px] min-h-[28px]">
              {tf}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
