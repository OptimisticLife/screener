import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Upload, Wallet } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import {
  deleteHoldingAPI,
  fetchPortfolioAPI,
  importHoldingsAPI,
  refreshPortfolioAPI,
  savePortfolioPlanAPI,
  updateCashBalanceAPI,
  upsertHoldingAPI
} from '../../../services/api.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { DashboardSkeleton } from '../../../components/common/PageSkeletons.jsx';
import { PortfolioSummaryHeader } from './PortfolioSummaryHeader.jsx';
import { HoldingsTable } from './HoldingsTable.jsx';
import { HoldingIntelligencePanel } from './HoldingIntelligencePanel.jsx';
import { CapitalDeploymentPlanner } from './CapitalDeploymentPlanner.jsx';
import { DailyBriefAndRisk } from './DailyBriefAndRisk.jsx';

export function PortfolioView() {
  const { user, setAuthModalOpen } = useAuth();
  const { allStocks, openStockDetail } = useScreener();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('');

  // Cash balance editor
  const [editingCash, setEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState('65000');

  // Add / Edit holding drawer
  const [formOpen, setFormOpen] = useState(false);
  const [formSymbol, setFormSymbol] = useState('');
  const [formName, setFormName] = useState('');
  const [formQty, setFormQty] = useState('');
  const [formAvg, setFormAvg] = useState('');
  const [savingHolding, setSavingHolding] = useState(false);

  // CSV / Bulk import drawer
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const loadPortfolio = useCallback(async () => {
    if (!user) {
      setData(null);
      setSelectedSymbol('');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchPortfolioAPI();
      setData(res);
      setCashInput(String(res?.summary?.cashBalance ?? 0));
      setSelectedSymbol(res?.holdings?.[0]?.symbol || '');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user?.email]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const handleSyncHoldings = async () => {
    setSyncing(true);
    setError('');
    try {
      const res = await refreshPortfolioAPI();
      setData(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveCash = async (e) => {
    e.preventDefault();
    const val = Number(cashInput);
    if (!Number.isFinite(val) || val < 0) return;
    try {
      const res = await updateCashBalanceAPI(val);
      setData(res);
      setEditingCash(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveHolding = async (e) => {
    e.preventDefault();
    setSavingHolding(true);
    setError('');
    try {
      const res = await upsertHoldingAPI({
        symbol: formSymbol,
        name: formName || formSymbol,
        qty: Number(formQty),
        avgBuyPrice: Number(formAvg)
      });
      setData(res);
      setSelectedSymbol(formSymbol.trim().toUpperCase().replace(/\.NS$/, ''));
      setFormOpen(false);
      setFormSymbol('');
      setFormName('');
      setFormQty('');
      setFormAvg('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingHolding(false);
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const lines = importText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed = lines
        .map((line) => {
          const parts = line.split(/[,\t]+/).map((p) => p.trim());
          if (parts.length < 3) return null;
          return {
            symbol: parts[0],
            qty: Number(parts[1]),
            avgBuyPrice: Number(parts[2]),
            name: parts[3] || parts[0]
          };
        })
        .filter((x) => x && Number.isFinite(x.qty) && Number.isFinite(x.avgBuyPrice));

      const res = await importHoldingsAPI(parsed);
      setData(res);
      setImportOpen(false);
      setImportText('');
      if (res?.holdings?.length) setSelectedSymbol(res.holdings[0].symbol);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteHolding = async (symbol) => {
    try {
      const res = await deleteHoldingAPI(symbol);
      setData(res);
      if (selectedSymbol === symbol) {
        setSelectedSymbol(res?.holdings?.[0]?.symbol || '');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSavePlan = async (plan) => {
    const res = await savePortfolioPlanAPI(plan);
    setData((prev) => (prev ? { ...prev, savedPlans: res.savedPlans } : prev));
  };

  const holdings = data?.holdings || [];
  const summary = data?.summary || {};
  const selected = useMemo(
    () => holdings.find((h) => h.symbol === selectedSymbol) || holdings[0] || null,
    [holdings, selectedSymbol]
  );

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <Card className="text-center">
          <CardContent className="py-10 space-y-4">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[20px] font-normal text-ink">Sign in to open your Portfolio</h2>
              <p className="mt-1.5 text-[13.5px] text-ink-secondary">
                Access your AI Portfolio Command Centre with 3-scenario averaging, ₹65,000 capital deployment, and daily holding briefs.
              </p>
            </div>
            <Button variant="primary" onClick={() => setAuthModalOpen(true)}>
              Sign In to Continue
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-5">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="ds-title">Portfolio Intelligence</h1>
          <p className="ds-subtitle mt-1">
            Daily technical, fundamental, macro &amp; averaging guidance for your holdings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSyncHoldings} disabled={syncing || loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing Holdings...' : 'Sync Holdings'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen((v) => !v)}>
            <Upload className="h-3.5 w-3.5" />
            <span>Import CSV</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => setFormOpen((v) => !v)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Holding</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#c44536]/25 bg-[#fdf5f5] px-4 py-3 text-[13px] text-bear">
          {error}
        </div>
      )}

      {/* Add / Edit Holding Drawer */}
      {formOpen && (
        <Card>
          <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-3">
            <CardTitle>Add or Update Holding</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleSaveHolding} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <input
                type="text"
                placeholder="NSE Symbol (e.g. LUPIN)"
                value={formSymbol}
                onChange={(e) => setFormSymbol(e.target.value.toUpperCase())}
                required
                className="h-10 rounded-xl border border-[rgba(24,17,16,0.1)] bg-[#f6f3ee]/80 px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
              />
              <input
                type="text"
                placeholder="Company Name (optional)"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="h-10 rounded-xl border border-[rgba(24,17,16,0.1)] bg-[#f6f3ee]/80 px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
              />
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Quantity"
                value={formQty}
                onChange={(e) => setFormQty(e.target.value)}
                required
                className="h-10 rounded-xl border border-[rgba(24,17,16,0.1)] bg-[#f6f3ee]/80 px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
              />
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Avg Buy Price (₹)"
                value={formAvg}
                onChange={(e) => setFormAvg(e.target.value)}
                required
                className="h-10 rounded-xl border border-[rgba(24,17,16,0.1)] bg-[#f6f3ee]/80 px-3 text-[13px] text-ink focus:outline-none focus:border-accent"
              />
              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="sm" disabled={savingHolding} className="flex-1">
                  {savingHolding ? 'Saving...' : 'Save'}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Bulk CSV Import Drawer */}
      {importOpen && (
        <Card>
          <CardHeader className="border-b border-[rgba(24,17,16,0.05)] pb-3">
            <CardTitle>Import Holdings (Symbol, Qty, Avg Price)</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'HEROMOTORS, 360, 162.20\nSYRMA, 20, 1698.20\nLUPIN, 12, 2357.03'}
                className="w-full rounded-xl border border-[rgba(24,17,16,0.1)] bg-[#f6f3ee]/80 p-3 text-[13px] text-ink focus:outline-none focus:border-accent"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setImportOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Import Holdings
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* 1. Top Summary Metrics + 1W..ALL Portfolio Curve */}
      <PortfolioSummaryHeader
        summary={summary}
        historySeries={data?.historySeries || []}
        risk={data?.risk || {}}
        editingCash={editingCash}
        cashInput={cashInput}
        setCashInput={setCashInput}
        setEditingCash={setEditingCash}
        onSaveCash={handleSaveCash}
      />

      {/* 2. My Holdings Table (Full Width) */}
      <HoldingsTable
        holdings={holdings}
        selectedSymbol={selected?.symbol}
        onSelect={setSelectedSymbol}
        loading={loading}
      />

      {/* 3. Selected Holding Deep Intelligence (4 Tabs: Signal/Averaging, Technical, Fundamental, Recovery) */}
      <HoldingIntelligencePanel
        holding={selected}
        cashBalance={summary.cashBalance ?? 65000}
        canOpenDetail={Boolean(selected && allStocks.some((s) => s.symbol === selected.symbol))}
        onOpenDetail={() => {
          const match = allStocks.find((s) => s.symbol === selected?.symbol);
          if (match) openStockDetail(match);
        }}
        onDelete={handleDeleteHolding}
        onSavePlan={handleSavePlan}
      />

      {/* 4. Available Investment Capital (₹65,000 Deployment Planner) */}
      <CapitalDeploymentPlanner
        cashPlan={data?.cashPlan || {}}
        onSelectSymbol={setSelectedSymbol}
        onOpenFreshStock={(sym) => {
          const match = allStocks.find((s) => s.symbol === sym);
          if (match) openStockDetail(match);
        }}
      />

      {/* 5. Global Macro, Today's Portfolio Brief & Portfolio Risk Management */}
      <DailyBriefAndRisk
        dailyBrief={data?.dailyBrief || {}}
        risk={data?.risk || {}}
        globalContext={data?.globalContext || {}}
        reportHistory={data?.reportHistory || []}
        savedPlans={data?.savedPlans || []}
      />
    </div>
  );
}
