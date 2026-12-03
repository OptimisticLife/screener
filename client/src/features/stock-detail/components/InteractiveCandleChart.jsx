import React, { useState, useMemo, useRef } from 'react';
import { fmt, fmtPrice, fmtVol, fmtChartDate } from '../../../utils/formatters.js';
import { calculateEMA, calculateBollingerBands, calculateVWAP } from '../../../utils/chartCalculations.js';

export function InteractiveCandleChart({
  candles = [],
  targetPrice,
  stopLossPrice,
  overlays = { bb: true, vwap: false, ema: true },
  chartType = 'candle',
  height = 430,
  onHoverCandle
}) {
  const [hoverData, setHoverData] = useState(null);
  const containerRef = useRef(null);

  // Normalize data and compute price bounds
  const chartData = useMemo(() => {
    if (!Array.isArray(candles) || candles.length === 0) return null;

    const data = candles.map((c, idx, arr) => {
      const close = Number(c.c !== undefined ? c.c : (c.close !== undefined ? c.close : (c[4] || 0)));
      const prevBar = arr[idx - 1] || c;
      const prevClose = Number(prevBar.c !== undefined ? prevBar.c : (prevBar.close !== undefined ? prevBar.close : (prevBar[4] || close)));
      let open = Number(c.o !== undefined ? c.o : (c.open !== undefined ? c.open : (c[1] !== undefined ? c[1] : 0)));
      if (!open || open === close) {
        open = prevClose > 0 ? prevClose : +(close * 0.995).toFixed(2);
      }
      let high = Number(c.h !== undefined ? c.h : (c.high !== undefined ? c.high : (c[2] || Math.max(open, close))));
      let low = Number(c.l !== undefined ? c.l : (c.low !== undefined ? c.low : (c[3] || Math.min(open, close))));
      high = Math.max(high, open, close);
      low = Math.min(low, open, close);
      const vol = Number(c.v !== undefined ? c.v : (c.volume !== undefined ? c.volume : (c[5] || 0)));

      return {
        d: c.d || c.date || c[0] || '',
        o: open,
        h: high,
        l: low,
        c: close,
        v: vol
      };
    }).filter((c) => c.c > 0);

    if (data.length === 0) return null;

    let minPrice = Math.min(...data.map((x) => x.l));
    let maxPrice = Math.max(...data.map((x) => x.h));
    const maxVol = Math.max(...data.map((x) => x.v), 1);

    if (targetPrice && targetPrice > 0) maxPrice = Math.max(maxPrice, targetPrice * 1.02);
    if (stopLossPrice && stopLossPrice > 0) minPrice = Math.min(minPrice, stopLossPrice * 0.98);

    const priceRange = maxPrice - minPrice || 1;
    // Generous breathing room (24% headroom top & bottom)
    const padding = priceRange * 0.24;
    const yMin = Math.max(0, minPrice - padding);
    const yMax = maxPrice + padding;

    // Overlay calculations
    const ema20 = overlays.ema ? calculateEMA(data, 20) : [];
    const ema50 = overlays.ema ? calculateEMA(data, 50) : [];
    const bb = overlays.bb ? calculateBollingerBands(data, 20, 2) : null;
    const vwap = overlays.vwap ? calculateVWAP(data) : [];

    return {
      data,
      yMin,
      yMax,
      maxVol,
      ema20,
      ema50,
      bb,
      vwap
    };
  }, [candles, targetPrice, stopLossPrice, overlays]);

  if (!chartData || chartData.data.length === 0) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', fontSize: '0.82rem' }}>
        No candlestick price action available for this timeframe.
      </div>
    );
  }

  const { data, yMin, yMax, maxVol, ema20, ema50, bb, vwap } = chartData;
  const count = data.length;

  const chartWidth = 960;
  const chartHeight = typeof height === 'number' ? height : 440;
  const topGutter = 16;
  const bottomGutter = 32;
  const rightGutter = 76;
  const leftGutter = 8;
  const rightPlotMargin = 12; // Clean minimal gap
  const plotHeight = chartHeight - bottomGutter;
  const plotWidth = chartWidth - rightGutter;

  const availableWidth = plotWidth - leftGutter - rightPlotMargin;
  const getX = (idx) => (count <= 1 ? leftGutter + availableWidth / 2 : leftGutter + (idx / (count - 1)) * availableWidth);
  const getY = (val) => topGutter + (plotHeight - topGutter - 14) * (1 - (val - yMin) / (yMax - yMin || 1)) + 7;
  const getVolY = (vol) => plotHeight - (vol / (maxVol || 1)) * ((plotHeight - topGutter) * 0.15);

  const barSpacing = count > 1 ? availableWidth / (count - 1) : availableWidth;
  // Dynamic candle width scaled to period count (up to 32px on short periods, min 4px on 1Y)
  const candleW = Math.max(4, Math.min(32, barSpacing * 0.65));

  // Overlay Lines Path
  const buildLinePath = (points) => {
    if (!points || points.length === 0) return '';
    return points
      .map((p, idx) => {
        const x = getX(p.index);
        const y = getY(p.value);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // Bollinger Bands Area
  const buildBBArea = () => {
    if (!bb || !bb.upper.length || !bb.lower.length) return '';
    const upperPts = bb.upper.map((p) => `${getX(p.index).toFixed(1)},${getY(p.value).toFixed(1)}`).join(' ');
    const lowerPts = [...bb.lower].reverse().map((p) => `${getX(p.index).toFixed(1)},${getY(p.value).toFixed(1)}`).join(' ');
    return `${upperPts} ${lowerPts}`;
  };

  // Area Path
  const buildAreaPath = () => {
    const pts = data.map((c, i) => `${getX(i).toFixed(1)},${getY(c.c).toFixed(1)}`);
    const linePath = `M ${pts.join(' L ')}`;
    const lastX = getX(count - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const areaPath = `${linePath} L ${lastX},${plotHeight} L ${firstX},${plotHeight} Z`;
    return { linePath, areaPath };
  };

  // 5 Ticks Grid
  const gridTicks = [
    yMax - (yMax - yMin) * 0.08,
    yMin + (yMax - yMin) * 0.75,
    yMin + (yMax - yMin) * 0.5,
    yMin + (yMax - yMin) * 0.25,
    yMin + (yMax - yMin) * 0.08
  ];

  // Multi-year detection for format e.g. '2 Jan 26' vs '2 Jun'
  const firstYear = data[0]?.d ? data[0].d.slice(0, 4) : '';
  const lastYear = data[count - 1]?.d ? data[count - 1].d.slice(0, 4) : '';
  const spansMultipleYears = firstYear && lastYear && firstYear !== lastYear;

  // Date Labels (up to 6 ticks)
  const numDateLabels = Math.min(6, Math.max(2, count));
  const step = Math.max(1, Math.floor(count / (numDateLabels - 1)));
  const dateIndices = [];
  for (let i = 0; i < count; i += step) {
    dateIndices.push(i);
  }
  if (!dateIndices.includes(count - 1)) {
    dateIndices.push(count - 1);
  }

  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const plotRatio = Math.max(0, Math.min(1, (clientX - leftGutter) / (rect.width * (availableWidth / chartWidth))));
    const idx = Math.round(plotRatio * (count - 1));
    const current = data[idx];
    if (current) {
      const prev = data[idx - 1] || current;
      const chgPct = prev.c ? +(((current.c - prev.c) / prev.c) * 100).toFixed(2) : 0;
      const chgAmt = prev.c ? +(current.c - prev.c).toFixed(2) : 0;
      const ema20Val = ema20.find((p) => p.index === idx)?.value;
      const ema50Val = ema50.find((p) => p.index === idx)?.value;
      const vwapVal = vwap.find((p) => p.index === idx)?.value;
      
      const info = {
        ...current,
        idx,
        x: getX(idx),
        y: getY(current.c),
        chgPct,
        chgAmt,
        ema20Val,
        ema50Val,
        vwapVal
      };
      setHoverData(info);
      if (onHoverCandle) onHoverCandle(info);
    }
  };

  const handleMouseLeave = () => {
    setHoverData(null);
    if (onHoverCandle) onHoverCandle(null);
  };

  const areaCurves = chartType === 'area' || chartType === 'line' ? buildAreaPath() : null;

  return (
    <div
      ref={containerRef}
      className="interactive-chart-viewport"
      style={{
        position: 'relative',
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : (height || '100%'),
        minHeight: '440px',
        overflow: 'hidden',
        userSelect: 'none',
        display: 'flex',
        flexDirection: 'column'
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
          </linearGradient>
          {/* Subtle drop shadow for hover candle glow */}
          <filter id="candleGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="var(--accent)" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Vertical Separator for Right Price Scale */}
        <line
          x1={plotWidth}
          y1="0"
          x2={plotWidth}
          y2={plotHeight}
          stroke="var(--separator)"
          strokeWidth="1"
        />

        {/* Horizontal Grid lines & Price Labels */}
        {gridTicks.map((price, i) => {
          const y = getY(price);
          return (
            <g key={i}>
              <line
                x1={leftGutter}
                y1={y}
                x2={plotWidth}
                y2={y}
                stroke="var(--separator)"
                strokeDasharray="4 4"
                strokeWidth="0.75"
              />
              <text
                x={plotWidth + 10}
                y={y + 3.5}
                fill="var(--text-tertiary)"
                fontSize="10.5"
                fontFamily="var(--font-mono)"
                fontWeight="500"
              >
                ₹{fmt(price, 0)}
              </text>
            </g>
          );
        })}

        {/* Bollinger Bands */}
        {overlays.bb && bb && (
          <g>
            <polygon points={buildBBArea()} fill="#BF5AF2" fillOpacity="0.07" />
            <path d={buildLinePath(bb.upper)} fill="none" stroke="#BF5AF2" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 3" />
            <path d={buildLinePath(bb.middle)} fill="none" stroke="#BF5AF2" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="0.8" />
            <path d={buildLinePath(bb.lower)} fill="none" stroke="#BF5AF2" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 3" />
          </g>
        )}

        {/* VWAP Line */}
        {overlays.vwap && vwap.length > 0 && (
          <path d={buildLinePath(vwap)} fill="none" stroke="#0284C7" strokeWidth="1.6" strokeOpacity="0.9" />
        )}

        {/* EMA Lines */}
        {overlays.ema && (
          <g>
            {ema20.length > 0 && <path d={buildLinePath(ema20)} fill="none" stroke="#0A84FF" strokeWidth="1.6" strokeOpacity="0.95" />}
            {ema50.length > 0 && <path d={buildLinePath(ema50)} fill="none" stroke="#FF9F0A" strokeWidth="1.6" strokeOpacity="0.95" />}
          </g>
        )}

        {/* Volume Histogram (Color-coded Green for Up, Red for Down) */}
        {data.map((c, i) => {
          const x = getX(i) - candleW / 2;
          const volY = getVolY(c.v);
          const barH = plotHeight - volY;
          const isUp = c.c >= c.o;
          const volFill = isUp ? '#089981' : '#F23645';
          const volStroke = isUp ? '#067A67' : '#D12836';

          return (
            <rect
              key={`vol-${i}`}
              x={x}
              y={volY}
              width={candleW}
              height={Math.max(1.5, barH)}
              fill={volFill}
              stroke={volStroke}
              strokeWidth="0.5"
              fillOpacity={hoverData && hoverData.idx === i ? 0.85 : 0.35}
              rx="1"
            />
          );
        })}

        {/* Area / Line Chart Mode */}
        {(chartType === 'area' || chartType === 'line') && areaCurves && (
          <g>
            {chartType === 'area' && <path d={areaCurves.areaPath} fill="url(#chartAreaGradient)" />}
            <path d={areaCurves.linePath} fill="none" stroke="#2962FF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {/* Candlestick Mode (TradingView Pine Green & Crimson Red Solid Bodies) */}
        {chartType === 'candle' &&
          data.map((c, i) => {
            const x = getX(i);
            const isUp = c.c >= c.o;
            const openY = getY(c.o);
            const closeY = getY(c.c);
            const bodyTop = Math.min(openY, closeY);
            const rawBodyH = Math.abs(openY - closeY);
            const bodyH = Math.max(3.5, rawBodyH);
            const wickTop = getY(c.h);
            const wickBottom = getY(c.l);
            const candleColor = isUp ? '#089981' : '#F23645';
            const candleBorder = isUp ? '#067A67' : '#D12836';
            const isHovered = hoverData && hoverData.idx === i;

            return (
              <g key={`candle-${i}`} filter={isHovered ? 'url(#candleGlow)' : undefined}>
                {/* Center Wick */}
                <line
                  x1={x}
                  y1={wickTop}
                  x2={x}
                  y2={wickBottom}
                  stroke={candleColor}
                  strokeWidth={isHovered ? 2 : Math.max(1.2, Math.min(2.2, candleW * 0.12))}
                  strokeLinecap="round"
                />
                {/* Solid Filled Rectangular Candlestick Body */}
                <rect
                  x={x - candleW / 2}
                  y={bodyTop}
                  width={candleW}
                  height={bodyH}
                  fill={candleColor}
                  stroke={candleBorder}
                  strokeWidth="0.75"
                  rx="1.5"
                />
              </g>
            );
          })}

        {/* Live Market Price Horizontal Dotted Line & Right Axis Badge */}
        {data.length > 0 && (
          (() => {
            const latestBar = data[data.length - 1];
            const latestC = latestBar.c;
            const prevBar = data[data.length - 2] || latestBar;
            const isUpLive = latestC >= prevBar.c;
            const liveColor = isUpLive ? '#089981' : '#F23645';
            const liveY = getY(latestC);

            return (
              <g key="live-price-marker">
                <line
                  x1={leftGutter}
                  y1={liveY}
                  x2={plotWidth}
                  y2={liveY}
                  stroke={liveColor}
                  strokeDasharray="2 2"
                  strokeWidth="1.1"
                  strokeOpacity="0.85"
                />
                {!hoverData && (
                  <g>
                    <rect
                      x={plotWidth + 4}
                      y={liveY - 9}
                      width="72"
                      height="18"
                      rx="3"
                      fill={liveColor}
                    />
                    <text
                      x={plotWidth + 40}
                      y={liveY + 3.5}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      ₹{fmtPrice(latestC)}
                    </text>
                  </g>
                )}
              </g>
            );
          })()
        )}

        {/* Target Guideline & Axis Badge */}
        {targetPrice && (
          <g>
            <line
              x1={leftGutter}
              y1={getY(targetPrice)}
              x2={plotWidth}
              y2={getY(targetPrice)}
              stroke="#089981"
              strokeDasharray="4 3"
              strokeWidth="1.3"
              strokeOpacity="0.9"
            />
            <rect
              x={plotWidth + 6}
              y={getY(targetPrice) - 9}
              width="68"
              height="18"
              rx="4"
              fill="var(--ind-green-bg)"
              stroke="#089981"
              strokeWidth="0.8"
            />
            <text
              x={plotWidth + 40}
              y={getY(targetPrice) + 3.5}
              textAnchor="middle"
              fill="#089981"
              fontSize="9"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              TGT ₹{fmt(targetPrice, 0)}
            </text>
          </g>
        )}

        {/* Stop Loss Guideline & Axis Badge */}
        {stopLossPrice && (
          <g>
            <line
              x1={leftGutter}
              y1={getY(stopLossPrice)}
              x2={plotWidth}
              y2={getY(stopLossPrice)}
              stroke="#F23645"
              strokeDasharray="4 3"
              strokeWidth="1.3"
              strokeOpacity="0.9"
            />
            <rect
              x={plotWidth + 6}
              y={getY(stopLossPrice) - 9}
              width="68"
              height="18"
              rx="4"
              fill="var(--ind-red-bg)"
              stroke="#F23645"
              strokeWidth="0.8"
            />
            <text
              x={plotWidth + 40}
              y={getY(stopLossPrice) + 3.5}
              textAnchor="middle"
              fill="#F23645"
              fontSize="9"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              SL ₹{fmt(stopLossPrice, 0)}
            </text>
          </g>
        )}

        {/* Interactive Hover Crosshair & Axis Callouts */}
        {hoverData && (
          <g>
            {/* Vertical Guide */}
            <line
              x1={hoverData.x}
              y1={0}
              x2={hoverData.x}
              y2={plotHeight}
              stroke="var(--text-tertiary)"
              strokeOpacity="0.6"
              strokeDasharray="3 3"
              strokeWidth="0.9"
            />
            {/* Horizontal Guide */}
            <line
              x1={leftGutter}
              y1={hoverData.y}
              x2={plotWidth}
              y2={hoverData.y}
              stroke="var(--text-tertiary)"
              strokeOpacity="0.6"
              strokeDasharray="3 3"
              strokeWidth="0.9"
            />
            {/* Cursor Center Dot */}
            <circle cx={hoverData.x} cy={hoverData.y} r="4" fill="var(--accent)" stroke="#FFFFFF" strokeWidth="1.5" />

            {/* Right Y-Axis Price Callout Badge */}
            <rect
              x={plotWidth + 4}
              y={hoverData.y - 9}
              width="72"
              height="18"
              rx="3"
              fill="var(--accent)"
            />
            <text
              x={plotWidth + 40}
              y={hoverData.y + 3.5}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontFamily="var(--font-mono)"
              fontWeight="700"
            >
              ₹{fmtPrice(hoverData.c)}
            </text>

            {/* Bottom X-Axis Time Callout Badge */}
            <rect
              x={hoverData.x - 38}
              y={plotHeight + 4}
              width="76"
              height="18"
              rx="3"
              fill="var(--surface-warm)"
              stroke="var(--border)"
              strokeWidth="0.8"
            />
            <text
              x={hoverData.x}
              y={plotHeight + 16}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="9"
              fontFamily="var(--font-mono)"
              fontWeight="600"
            >
              {fmtChartDate(hoverData.d, spansMultipleYears)}
            </text>
          </g>
        )}

        {/* Date Labels on X Axis (Clean '2 Jun', '18 Dec', '2 Jan 26') */}
        {dateIndices.map((idx) => {
          const item = data[idx];
          if (!item) return null;
          const label = fmtChartDate(item.d, spansMultipleYears);
          return (
            <text
              key={idx}
              x={getX(idx)}
              y={chartHeight - 10}
              fill="var(--text-tertiary)"
              fontSize="9.5"
              textAnchor="middle"
              fontFamily="var(--font-mono)"
              fontWeight="500"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}


