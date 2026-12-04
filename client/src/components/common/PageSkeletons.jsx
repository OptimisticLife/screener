import React from 'react';
import { Skeleton } from './UI.jsx';

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Title */}
      <div className="space-y-2">
        <Skeleton height={34} width={220} radius="var(--radius-md)" />
        <Skeleton height={16} width={290} radius="var(--radius-sm)" />
      </div>

      {/* Market Overview Card */}
      <Skeleton height={300} radius="20px" />

      {/* Opportunities + Market Movers */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Skeleton height={320} radius="20px" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton height={320} radius="20px" />
        </div>
      </div>

      {/* News + Sector Performance */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Skeleton height={240} radius="20px" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton height={240} radius="20px" />
        </div>
      </div>
    </div>
  );
}

export function StockDetailSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hero Banner */}
      <Skeleton height={190} radius="22px" />

      {/* Chart + Confidence Card */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Skeleton height={360} radius="20px" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton height={360} radius="20px" />
        </div>
      </div>

      {/* Technical Setup + Price Performance */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Skeleton height={260} radius="20px" />
        </div>
        <div className="lg:col-span-5">
          <Skeleton height={260} radius="20px" />
        </div>
      </div>
    </div>
  );
}
