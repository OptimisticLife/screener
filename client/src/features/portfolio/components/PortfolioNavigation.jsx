import React from 'react';

const SUB_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'holdings', label: 'Holdings' },
  { id: 'ai', label: 'AI Analysis' },
  { id: 'capital', label: 'Capital' },
  { id: 'performance', label: 'Performance' },
  { id: 'history', label: 'History' }
];

export function PortfolioNavigation({ activeTab, onChange, counts = {} }) {
  return (
    <nav
      aria-label="Portfolio sections"
      className="flex w-full overflow-x-auto border-b border-[#ECEAE5] gap-1 pb-px"
    >
      {SUB_TABS.map((t) => {
        const active = activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13px] transition-colors cursor-pointer ${
              active
                ? 'border-accent text-ink font-normal'
                : 'border-transparent text-[#858585] hover:text-ink'
            }`}
          >
            {t.label}
            {t.id === 'holdings' && counts.holdings != null && (
              <span className="ds-num ml-1.5 rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] text-ink-secondary">
                {counts.holdings}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
