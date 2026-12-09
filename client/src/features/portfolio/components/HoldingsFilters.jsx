import React from 'react';

const FILTERS = [
  { id: 'all', label: 'All Holdings' },
  { id: 'profitable', label: 'Profitable' },
  { id: 'loss', label: 'Loss Making' },
  { id: 'strong', label: 'Strong Fundamentals' },
  { id: 'avg', label: 'Averaging Opportunities' },
  { id: 'risk', label: 'High Risk' }
];

export function HoldingsFilters({ value, onChange }) {
  return (
    <div className="flex w-full overflow-x-auto gap-1.5 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => onChange(f.id)}
          className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
            value === f.id
              ? 'bg-accent text-white'
              : 'bg-[#F7F5F0] text-[#858585] hover:text-ink'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}
