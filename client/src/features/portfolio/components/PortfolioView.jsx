import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Wallet } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import {
  deleteHoldingAPI,
  fetchPortfolioAPI,
  importHoldingsAPI,
  refreshPortfolioAPI,
  savePortfolioPlanAPI,
  updateCashBalanceAPI
} from '../../../services/api.js';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { DashboardSkeleton } from '../../../components/common/PageSkeletons.jsx';
import { PortfolioHeader } from './PortfolioHeader.jsx';
import { PortfolioSnapshot } from './PortfolioSnapshot.jsx';
import { HoldingsTable } from './HoldingsTable.jsx';
import { HoldingDetailWorkspace } from './HoldingDetailWorkspace.jsx';

export function PortfolioView() {
  const { user, setAuthModalOpen } = useAuth();
  const { allStocks, openStockDetail } = useScreener();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [detailSymbol, setDetailSymbol] = useState(null);

  // Cash balance editor
  const [editingCash, setEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState('65000');

  // CSV / Bulk import drawer
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');

  const loadPortfolio = useCallback(async () => {
    if (!user) {
      setData(null);
      setDetailSymbol(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetchPortfolioAPI();
      setData(res);
      setCashInput(String(res?.summary?.cashBalance ?? 0));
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
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteHolding = async (symbol) => {
    try {
      const res = await deleteHoldingAPI(symbol);
      setData(res);
      if (detailSymbol === symbol) setDetailSymbol(null);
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
  const activeDetailHolding = useMemo(
    () => (detailSymbol ? holdings.find((h) => h.symbol === detailSymbol) || null : null),
    [holdings, detailSymbol]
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
              <p className="mt-1.5 text-[13.5px] text-[#858585]">
                Track your holdings and click any stock to inspect AI signals and averaging scenarios.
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
    <div className="mx-auto max-w-[1280px] space-y-5">
      {!activeDetailHolding && (
        <PortfolioHeader
          updatedAt={data?.updatedAt}
          syncing={syncing}
          loading={loading}
          onSync={handleSyncHoldings}
          onToggleImport={() => setImportOpen((v) => !v)}
        />
      )}

      {error && (
        <div className="rounded-xl border border-[#C75C56]/30 bg-[#fdf5f5] px-4 py-3 text-[13px] text-bear">
          {error}
        </div>
      )}

      {/* Bulk CSV Import Drawer */}
      {importOpen && !activeDetailHolding && (
        <Card>
          <CardHeader className="border-b border-[#ECEAE5] pb-3">
            <CardTitle>Import Holdings (Symbol, Qty, Avg Price)</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'HEROMOTORS, 360, 162.20\nSYRMA, 20, 1698.20\nLUPIN, 12, 2357.03'}
                className="w-full rounded-xl border border-[#ECEAE5] bg-[#F7F5F0] p-3 text-[13px] text-ink focus:outline-none focus:border-accent"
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

      {activeDetailHolding ? (
        <HoldingDetailWorkspace
          holding={activeDetailHolding}
          cashBalance={summary.cashBalance ?? 0}
          canOpenFullPage={allStocks.some((s) => s.symbol === activeDetailHolding.symbol)}
          onBack={() => setDetailSymbol(null)}
          onOpenFullPage={() => {
            const match = allStocks.find((s) => s.symbol === activeDetailHolding.symbol);
            if (match) openStockDetail(match);
          }}
          onDelete={handleDeleteHolding}
          onSavePlan={handleSavePlan}
        />
      ) : (
        <>
          <PortfolioSnapshot
            summary={summary}
            risk={data?.risk || {}}
            editingCash={editingCash}
            cashInput={cashInput}
            setCashInput={setCashInput}
            setEditingCash={setEditingCash}
            onSaveCash={handleSaveCash}
          />

          <HoldingsTable
            holdings={holdings}
            onOpenDetail={(sym) => setDetailSymbol(sym)}
            loading={loading}
          />
        </>
      )}
    </div>
  );
}
