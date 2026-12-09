import React from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import { Button } from '../../../components/ui/button.jsx';

export function PortfolioHeader({
  updatedAt,
  syncing,
  loading,
  onSync,
  onToggleImport
}) {
  const formattedTs = updatedAt
    ? new Date(updatedAt).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Live';

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="ds-num text-[12px] text-[#858585]">
        Updated {formattedTs} IST
      </div>

      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onSync} disabled={syncing || loading} className="h-9">
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync'}</span>
        </Button>

        <Button variant="primary" size="sm" onClick={onToggleImport} className="h-9">
          <Upload className="h-3.5 w-3.5" />
          <span>Import CSV</span>
        </Button>
      </div>
    </header>
  );
}
