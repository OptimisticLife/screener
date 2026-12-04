import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '../../../components/ui/tabs.jsx';

export const STANDARD_PERIODS = ['1D', '5D', '30D', '6M', '1Y'];

export function PeriodSelector({ value, onChange, periods = STANDARD_PERIODS, className }) {
  return (
    <Tabs value={value} onValueChange={onChange} className={className}>
      <TabsList className="flex-nowrap p-0.5">
        {periods.map((p) => (
          <TabsTrigger key={p} value={p} className="whitespace-nowrap px-2.5 py-1 text-[11px]">
            {p}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
