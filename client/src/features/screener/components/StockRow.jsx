import React from "react";
import { useScreener } from "../../../context/ScreenerContext.jsx";
import {
  fmtPrice,
  fmtMktCap,
  fmtPercent,
  fmtRatio,
  cleanSector,
} from "../../../utils/formatters.js";
import { getActionableSummary } from "../../../utils/technicalAnalysis.js";
import { Badge, Button } from "../../../components/common/UI.jsx";
import Icon from "../../../components/common/Icon.jsx";

function extractStockMetrics(stock) {
  const ind = stock.indicators || {};
  const setup = stock.setup || {};
  const cmp =
    stock.price != null
      ? stock.price
      : ind.latestClose != null
        ? ind.latestClose
        : setup.entry || 0;
  const dayChg =
    stock.changePercent != null
      ? stock.changePercent
      : ind.dailyChangePercent || 0;
  const monthChg =
    stock.monthlyChangePercent != null
      ? stock.monthlyChangePercent
      : ind.monthlyChangePercent || 0;
  const mcapVal = stock.marketCap || stock.mcap || ind.marketCap || 0;
  const relVolVal = stock.relVol != null ? stock.relVol : ind.relVol || 1.0;
  const sectorStr = cleanSector(stock.sector || "Other Sectors");

  const opp = getActionableSummary(stock);
  const isBreakout = stock._breakout || setup.type === "breakout";
  const isReversal = stock._reversal || setup.type === "reversal";

  const extractScore = (val) => {
    if (typeof val === "number" && !isNaN(val)) return val;
    if (typeof val === "string") {
      const match = val.match(/\d+/);
      if (match) return parseInt(match[0], 10);
    }
    return null;
  };

  const rawScore =
    extractScore(stock.confidenceScore) ??
    extractScore(stock.confidence?.scoreOutOf10) ??
    extractScore(stock.confidence?.score) ??
    extractScore(stock.setup?.score) ??
    extractScore(opp.confidenceScore) ??
    7;

  const scoreNum = Math.max(1, Math.min(10, Math.round(rawScore)));
  const scoreTone = scoreNum >= 7 ? "bull" : scoreNum >= 5 ? "warn" : "bear";

  return {
    cmp,
    dayChg,
    monthChg,
    mcapStr: fmtMktCap(mcapVal, false),
    relVolVal,
    sectorStr,
    isBreakout,
    isReversal,
    scoreNum,
    scoreTone,
  };
}

export function StockRow({ stock }) {
  const { bookmarks, toggleBookmark, openStockDetail } = useScreener();
  const isBookmarked = bookmarks.has(stock.symbol);
  const m = extractStockMetrics(stock);

  return (
    <tr
      onClick={() => openStockDetail(stock)}
      title={`Open ${stock.symbol} details`}
    >
      <td
        onClick={(e) => {
          e.stopPropagation();
          toggleBookmark(stock.symbol);
        }}
      >
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={
            isBookmarked ? "Remove from Watchlist" : "Add to Watchlist"
          }
        >
          <Icon
            name="bookmark"
            size={15}
            color={isBookmarked ? "var(--ds-warn)" : "var(--ds-text-muted)"}
            fill={isBookmarked ? "var(--ds-warn)" : "none"}
          />
        </Button>
      </td>

      <td>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-2)",
          }}
        >
          <span className="ds-h3">{stock.symbol}</span>
          {m.isBreakout && <Badge tone="bull">Breakout</Badge>}
          {!m.isBreakout && m.isReversal && (
            <Badge tone="accent">Reversal</Badge>
          )}
        </div>
        <div className="ds-stock-name-sub">
          {stock.name || stock.symbol} · {m.sectorStr}
        </div>
      </td>

      <td className="num ds-num">₹{fmtPrice(m.cmp)}</td>

      <td
        className={`num ds-num ${m.dayChg >= 0 ? "ds-bull-text" : "ds-bear-text"}`}
      >
        {fmtPercent(m.dayChg)}
      </td>

      <td
        className={`num ds-num ${m.monthChg >= 0 ? "ds-bull-text" : "ds-bear-text"}`}
      >
        {fmtPercent(m.monthChg)}
      </td>

      <td className="num ds-num">{m.mcapStr}</td>

      <td className="num ds-num">{fmtRatio(m.relVolVal)}x</td>

      <td className="num">
        <Badge tone={m.scoreTone} className="ds-num">
          {m.scoreNum}/10
        </Badge>
      </td>
    </tr>
  );
}

export function StockMobileCard({ stock }) {
  const { bookmarks, toggleBookmark, openStockDetail } = useScreener();
  const isBookmarked = bookmarks.has(stock.symbol);
  const m = extractStockMetrics(stock);

  return (
    <div
      className="ds-stock-card"
      onClick={() => openStockDetail(stock)}
      role="button"
      tabIndex={0}
    >
      <div className="ds-stock-card-top">
        <div className="ds-stock-card-left">
          <span className="ds-h3">{stock.symbol}</span>
          {m.isBreakout && <Badge tone="bull">Breakout</Badge>}
          {!m.isBreakout && m.isReversal && (
            <Badge tone="accent">Reversal</Badge>
          )}
        </div>
        <div className="ds-stock-card-right">
          <span className="ds-h3 ds-num">₹{fmtPrice(m.cmp)}</span>
          <Badge tone={m.dayChg >= 0 ? "bull" : "bear"} className="ds-num">
            {fmtPercent(m.dayChg)}
          </Badge>
        </div>
      </div>

      <div className="ds-stock-card-bottom">
        <div className="ds-stock-card-meta ds-num">
          <span>MCap {m.mcapStr}</span>
          <span>·</span>
          <span>RVol {fmtRatio(m.relVolVal)}x</span>
          <span>·</span>
          <span>Score {m.scoreNum}/10</span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          iconOnly
          onClick={(e) => {
            e.stopPropagation();
            toggleBookmark(stock.symbol);
          }}
          aria-label={
            isBookmarked ? "Remove from Watchlist" : "Add to Watchlist"
          }
        >
          <Icon
            name="bookmark"
            size={15}
            color={isBookmarked ? "var(--ds-warn)" : "var(--ds-text-muted)"}
            fill={isBookmarked ? "var(--ds-warn)" : "none"}
          />
        </Button>
      </div>
    </div>
  );
}
