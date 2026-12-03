import React, { useMemo, useState, useEffect } from "react";
import { useScreener } from "../../../context/ScreenerContext.jsx";
import { ScreenerTable } from "./ScreenerTable.jsx";
import { cleanSector } from "../../../utils/formatters.js";
import {
  Badge,
  BottomSheet,
  Button,
  SegmentedControl,
  Select,
} from "../../../components/common/UI.jsx";

const PAGE_SIZE = 60;

const SORT_OPTIONS = [
  { value: "mcap", label: "Market Cap" },
  { value: "dailyChange", label: "1D Change %" },
  { value: "monthlyChange", label: "1M Change %" },
  { value: "price", label: "Price (INR)" },
  { value: "relVol", label: "Relative Volume" },
  { value: "score", label: "Score" },
  { value: "symbol", label: "Symbol (A-Z)" },
];

export function ScreenerView() {
  const {
    allStocks,
    selectedSector,
    setSelectedSector,
    sectors,
    searchQuery,
    sortKey,
    sortDir,
    handleSort,
    showToast,
  } = useScreener();

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [selectedSector, searchQuery, sortKey, sortDir]);

  const filteredStocks = useMemo(() => {
    let list = allStocks;

    if (selectedSector !== "all") {
      list = list.filter((s) => cleanSector(s.sector) === selectedSector);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().replace(/[\s\-_]+/g, "");
      list = list.filter((s) => {
        const sym = (s.symbol || "").toLowerCase().replace(/[\s\-_]+/g, "");
        const name = (s.name || "").toLowerCase().replace(/[\s\-_]+/g, "");
        return sym.includes(q) || name.includes(q);
      });
    }

    return [...list].sort((a, b) => {
      let valA = 0;
      let valB = 0;
      const indA = a.indicators || {};
      const indB = b.indicators || {};

      switch (sortKey) {
        case "symbol":
          return sortDir === "asc"
            ? (a.symbol || "").localeCompare(b.symbol || "")
            : (b.symbol || "").localeCompare(a.symbol || "");
        case "sector":
          return sortDir === "asc"
            ? (a.sector || "").localeCompare(b.sector || "")
            : (b.sector || "").localeCompare(a.sector || "");
        case "mcap":
          valA = a.marketCap || a.mcap || indA.marketCap || 0;
          valB = b.marketCap || b.mcap || indB.marketCap || 0;
          break;
        case "price":
          valA = a.price || indA.latestClose || 0;
          valB = b.price || indB.latestClose || 0;
          break;
        case "dailyChange":
          valA =
            a.changePercent != null
              ? a.changePercent
              : indA.dailyChangePercent || 0;
          valB =
            b.changePercent != null
              ? b.changePercent
              : indB.dailyChangePercent || 0;
          break;
        case "monthlyChange":
          valA =
            a.monthlyChangePercent != null
              ? a.monthlyChangePercent
              : indA.monthlyChangePercent || 0;
          valB =
            b.monthlyChangePercent != null
              ? b.monthlyChangePercent
              : indB.monthlyChangePercent || 0;
          break;
        case "volume":
          valA = a.volume || indA.volume || 0;
          valB = b.volume || indB.volume || 0;
          break;
        case "relVol":
          valA = a.relVol != null ? a.relVol : indA.relVol || 1;
          valB = b.relVol != null ? b.relVol : indB.relVol || 1;
          break;
        case "score":
        case "rating": {
          const getNum = (s) => {
            const val =
              s.confidenceScore ||
              s.confidence?.scoreOutOf10 ||
              s.confidence?.score ||
              s.setup?.score ||
              7;
            if (typeof val === "number" && !isNaN(val)) return val;
            const match = String(val).match(/\d+/);
            return match ? parseInt(match[0], 10) : 7;
          };
          valA = getNum(a);
          valB = getNum(b);
          break;
        }
        default:
          valA = a.marketCap || a.mcap || 0;
          valB = b.marketCap || b.mcap || 0;
      }

      return sortDir === "asc" ? valA - valB : valB - valA;
    });
  }, [allStocks, selectedSector, searchQuery, sortKey, sortDir]);

  const visibleStocks = useMemo(
    () => filteredStocks.slice(0, visibleCount),
    [filteredStocks, visibleCount],
  );

  const handleExportCSV = () => {
    if (filteredStocks.length === 0) {
      showToast("No stocks available to export", "error");
      return;
    }

    const headers = [
      "Symbol",
      "Company Name",
      "Sector",
      "Market Cap (Cr)",
      "CMP",
      "Daily Change %",
      "Monthly Change %",
      "Rating (10)",
    ];
    const rows = filteredStocks.map((s) => {
      const ind = s.indicators || {};
      const setup = s.setup || {};
      return [
        s.symbol,
        `"${(s.name || s.symbol).replace(/"/g, '""')}"`,
        `"${(s.sector || "General").replace(/"/g, '""')}"`,
        s.mcap || 0,
        ind.latestClose || s.price || 0,
        ind.dailyChangePercent || 0,
        ind.monthlyChangePercent || 0,
        `"${setup.title || "Standard"}"`,
      ].join(",");
    });

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `nifty_screener_all_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Exported CSV successfully", "success");
  };

  return (
    <div className="ds-screener">
      <div className="ds-screener-toolbar">
        <div className="ds-screener-title-group">
          <h2 className="ds-h2">NSE Universe</h2>
          <Badge tone="neutral" className="ds-num">
            {filteredStocks.length}
          </Badge>
          {selectedSector !== "all" && (
            <Badge tone="accent">{selectedSector}</Badge>
          )}
        </div>

        <div className="ds-screener-controls-desktop">
          <div style={{ width: 200 }}>
            <Select
              aria-label="Filter by sector"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
            >
              <option value="all">All Sectors</option>
              {sectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </Select>
          </div>

          <Button variant="secondary" icon="download" onClick={handleExportCSV}>
            CSV
          </Button>
        </div>

        <div className="ds-screener-controls-mobile">
          <Button
            variant="secondary"
            size="sm"
            icon="sliders-horizontal"
            onClick={() => setFilterSheetOpen(true)}
          >
            Filter & Sort
          </Button>
        </div>
      </div>

      <ScreenerTable
        stocks={visibleStocks}
        totalCount={filteredStocks.length}
      />

      {filteredStocks.length > visibleCount && (
        <div className="ds-list-footer">
          <Button
            variant="secondary"
            icon="chevron-down"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          >
            Show More ({filteredStocks.length - visibleCount} remaining)
          </Button>
        </div>
      )}

      <BottomSheet
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sort"
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-4)",
          }}
        >
          <Select
            label="Sector"
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
          >
            <option value="all">All Sectors</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </Select>

          <Select
            label="Sort By"
            value={sortKey}
            onChange={(e) => handleSort(e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="ds-field">
            <span className="ds-caption">Order</span>
            <SegmentedControl
              value={sortDir}
              onChange={() => handleSort(sortKey)}
              options={[
                { value: "desc", label: "High → Low" },
                { value: "asc", label: "Low → High" },
              ]}
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: "var(--space-2)",
              marginTop: "var(--space-2)",
            }}
          >
            <Button
              variant="ghost"
              style={{ flex: 1 }}
              onClick={() => {
                setSelectedSector("all");
                setFilterSheetOpen(false);
              }}
            >
              Reset
            </Button>
            <Button
              variant="secondary"
              icon="download"
              style={{ flex: 1 }}
              onClick={() => {
                handleExportCSV();
                setFilterSheetOpen(false);
              }}
            >
              Export CSV
            </Button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
