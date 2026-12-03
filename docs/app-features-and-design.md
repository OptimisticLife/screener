# Stock Screener — Features & Design Specification

This document tracks all validated features, algorithmic rules, and UI/UX design specifications for the Nifty Stock Screener platform.

---

## 1. Data Universe & Data Quality Gates
- **Market Capitalization Cutoff**: Strict minimum market capitalization of **₹1,000 Crore** (`1e10 INR`). Stocks below this cutoff are automatically filtered out before analysis.
- **Data Validation Engine (`dataValidator.js`)**:
  - Validates price integrity (`CMP > 0`).
  - Validates minimum candle bar depth (>= 10–25 daily/weekly candles).
  - Validates trading volume integrity (`Volume >= 0`).
  - Eliminates stale, duplicate, corrupted, or NaN metrics before feeding into the opportunity engine.
- **Zero-Gap Precision Metric Extraction**:
  - Automatically computes exact latest daily volume and relative volume (`v / avg20Vol`) from verified daily candle series if fundamental quotes are sparse.
  - Ensures 100% complete population of price, volume, relative volume, daily change, 30-day change, and market cap across all qualifying stocks.

---

## 2. Resistance Breakout Detection
- **Dynamic Resistance Zones**: Uses 20-day, 50-day, and 52-week swing high resistances rather than hardcoded levels.
- **Breakout Confirmation**: Requires price closing at or above the key resistance zone with relative volume expansion (**RVol >= 1.25x**).
- **False Breakout Filtering**: Excludes weak volume attempts or candles with excessive upper wick price rejections.
- **Historical Outcome Evaluation**: Backtests past breakout occurrences for each stock to calculate the historical follow-through win-rate.

---

## 3. Smart Continuous Downtrend & Dip Reversal Engine
- **Decline Threshold**: Identifies stocks experiencing a continuous cumulative decline of **> ~7%** (typically 7%–20%) from recent swing peaks.
- **Adverse Catalyst Filter**: Scans company news and filings for negative keywords (e.g. *fraud, investigation, penalty, SEBI probe, loss widens*). Stocks with active negative catalysts are strictly excluded from technical bounce recommendations.
- **Normal Retracement Filter**: Excludes stocks that underwent massive prior rallies (>55% run-up in 3–6 months) and are simply undergoing natural mean-reversion.
- **Sector-Wide Correction Filter**: Differentiates between isolated stock opportunities and broad-based cyclical sector sell-offs.
- **Technical Stabilization**: Requires base stabilization or RSI rebound (e.g. RSI <= 40, positive bounce from recent support).

---

## 4. Sector-Wise & Statistical Seasonality Engine
- **Multi-Year Historical Analysis**: Aggregates sector performance across calendar months and quarters.
- **Probabilistic Edge**: Computes monthly win-rates (% positive years) and average returns to identify seasonal tailwinds and headwinds without hardcoded assumptions.

---

## 5. Multi-Factor Probabilistic Confidence Score (1–10)
- **10-Point Score**:
  - **8–10 / 10**: High Confidence (strong setup + volume surge + solid historical win-rate + clean catalyst check).
  - **6–7 / 10**: Moderate Confidence (valid technical setup with average volume/seasonality).
  - **1–5 / 10**: Low Confidence / Consolidation baseline.
- **Transparent Factors**: Lists specific contributing reasons for the score.
- **Probabilistic Presentation**: Explicitly presented as probabilistic likelihood rather than financial certainty.

---

## 6. Dashboard Table & Actionable Opportunity Column
- **Crisp Scannable Columns**:
  1. Watchlist Bookmark
  2. Stock Symbol & Company Name (with Breakout / Dip Reversal mini-badge)
  3. Price (INR)
  4. Daily Change %
  5. 30-Day Change %
  6. Volume
  7. Relative Volume (RVol)
  8. Market Cap (INR)
  9. Sector
  10. **Actionable Opportunity Summary**:
      - **Suggested Entry Zone** (e.g. `₹1,240 – 1,255`)
      - **Expected Move %** (e.g. `+5.2%`)
      - **Time Horizon** (e.g. `4 – 8 Days`)
      - **Confidence Score** (e.g. `8/10`)
- **Plan Action**: Moved from table rows into the **Stock Details Page** to keep the dashboard uncluttered.

---

## 7. Deep Stock Details Page
- **Interactive Chart & Overlays**: Candlestick / Line chart with 1W, 10D, 1M, 1Y views, EMA, VWAP, Bollinger Bands, and OHLC HUD.
- **Opportunity Scenarios**: Entry Zone, Base Target (+5%), Bull Target (+9%), Stop Loss (-2.5%), Time Horizon, and Risk-to-Reward ratio.
- **Confidence Score Breakdown**: Detailed 1–10 score with contributing factor explanations.
- **Sector & Seasonality Card**: Historical calendar win-rates and seasonal cycle tendencies.
- **Live News & Catalyst Review**: Real-time news sentiment and adverse catalyst verification.
- **Position Planning CTA**: Direct button to launch position sizing and capital allocation calculations.

---

## 8. Hourly Automated Analysis Pipeline
- **Frequency**: Automatic refresh and full multi-stage analysis every **1 hour** + daily **9:00 AM IST** market opening refresh.
- **Separated Stages**:
  1. `FETCHING_DATA`: Fetch latest prices and historical candles.
  2. `VALIDATING_DATA`: Enforce ₹1,000 Cr cutoff and sanitize metrics.
  3. `UPDATING_UNIVERSE`: Update eligible stock universe.
  4. `TECHNICAL_ANALYSIS`: Compute dynamic resistance, moving averages, and indicators.
  5. `HISTORICAL_PATTERNS`: Backtest historical setup outcomes.
  6. `SECTOR_SEASONALITY`: Evaluate calendar seasonality and consistency.
  7. `CHECKING_CATALYSTS`: Verify news and filter out adverse catalysts.
  8. `CALCULATING_SCORES`: Compute confidence scores and actionable setups.
  9. `COMPLETE`: Persist data and notify UI.
- **UI Status Indicator**: Top bar live badge showing the current stage and progress.

---

## 9. Design System & Tokens
- **Background**: Subtle, classy light gradient (`#F8FAFC` base with gentle radial gradients).
- **Cards & Elevation**: Refined card containers with subtle borders (`#E2E8F0`) and depth shadows (`0 1px 3px rgba(0,0,0,0.03)`).
- **Typography**: Apple SF Pro system typography with high-contrast slate text hierarchy (`#0F172A`, `#334155`, `#64748B`).
- **Icons**: 100% consistent Lucide SVG icons (no emoji icons).
