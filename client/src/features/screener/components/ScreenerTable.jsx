import React from "react";
import { useScreener } from "../../../context/ScreenerContext.jsx";
import { StockRow, StockMobileCard } from "./StockRow.jsx";
import { EmptyState } from "../../../components/common/CommonUI.jsx";
import { Card, Skeleton } from "../../../components/common/UI.jsx";
import Icon from "../../../components/common/Icon.jsx";

export function ScreenerTable({ stocks, totalCount }) {
  const { loading, sortKey, sortDir, handleSort } = useScreener();

  const renderSortIcon = (key) => {
    if (sortKey !== key) return null;
    return (
      <Icon
        name={sortDir === "asc" ? "arrow-up" : "arrow-down"}
        size={12}
        style={{
          marginLeft: 4,
          verticalAlign: "middle",
          color: "var(--ds-accent)",
        }}
      />
    );
  };

  if (loading) {
    return (
      <Card
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} height={38} />
        ))}
      </Card>
    );
  }

  if (stocks.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="layers"
          title="No Matching Stocks"
          body="No stocks matching your filter criteria with Market Cap >= ₹1,000 Cr."
        />
      </Card>
    );
  }

  return (
    <>
      {/* Desktop Table (>= 768px) */}
      <div className="ds-table-card">
        <div className="ds-table-scroll">
          <table className="ds-table">
            <thead>
              <tr>
                <th style={{ width: 44 }} aria-label="Bookmark">
                  <Icon name="bookmark" size={14} />
                </th>
                <th className="sortable" onClick={() => handleSort("symbol")}>
                  Stock ({totalCount ?? stocks.length})
                  {renderSortIcon("symbol")}
                </th>
                <th
                  className="sortable num"
                  onClick={() => handleSort("price")}
                >
                  Price
                  {renderSortIcon("price")}
                </th>
                <th
                  className="sortable num"
                  onClick={() => handleSort("dailyChange")}
                >
                  1D %{renderSortIcon("dailyChange")}
                </th>
                <th
                  className="sortable num"
                  onClick={() => handleSort("monthlyChange")}
                >
                  1M %{renderSortIcon("monthlyChange")}
                </th>
                <th className="sortable num" onClick={() => handleSort("mcap")}>
                  MCap (Cr)
                  {renderSortIcon("mcap")}
                </th>
                <th
                  className="sortable num"
                  onClick={() => handleSort("relVol")}
                >
                  Rel Vol
                  {renderSortIcon("relVol")}
                </th>
                <th
                  className="sortable num"
                  onClick={() => handleSort("score")}
                >
                  Score
                  {renderSortIcon("score")}
                </th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((stock) => (
                <StockRow key={stock.symbol} stock={stock} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card List (< 768px) */}
      <div className="ds-mobile-list">
        {stocks.map((stock) => (
          <StockMobileCard key={stock.symbol} stock={stock} />
        ))}
      </div>
    </>
  );
}
