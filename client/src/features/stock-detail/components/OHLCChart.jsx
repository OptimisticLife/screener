import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickSeries, ColorType, HistogramSeries, LineSeries, createChart } from 'lightweight-charts';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { ChartTimeframeSelector } from './ChartTimeframeSelector.jsx';
import { TechnicalIndicatorSelector } from './TechnicalIndicatorSelector.jsx';
import { Skeleton } from '../../../components/common/UI.jsx';
import { fmt } from '../../../utils/formatters.js';

function normalizeSeriesData(candles = [], intraday = false) {
  const seen = new Set();
  const out = [];
  for (const bar of candles) {
    const t = intraday && typeof bar.time === 'number'
      ? bar.time
      : (bar.d || bar.date || bar.time);
    const o = Number(bar.o ?? bar.open ?? bar.c ?? bar.close ?? bar[1] ?? bar[4] ?? 0);
    const h = Number(bar.h ?? bar.high ?? bar[2] ?? o);
    const l = Number(bar.l ?? bar.low ?? bar[3] ?? o);
    const c = Number(bar.c ?? bar.close ?? bar[4] ?? 0);
    const v = Number(bar.v ?? bar.volume ?? bar[5] ?? 0);
    if (!t || !c || isNaN(c)) continue;
    const key = String(t);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ time: t, open: o || c, high: Math.max(h, o || c, c), low: Math.min(l || c, o || c, c), close: c, volume: v });
  }
  return out;
}

function computeSMA(data, period) {
  const res = [];
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i].close;
    if (i >= period) sum -= data[i - period].close;
    if (i >= period - 1) res.push({ time: data[i].time, value: +(sum / period).toFixed(2) });
  }
  return res;
}

function computeEMA(data, period) {
  if (data.length < period) return [];
  const k = 2 / (period + 1);
  let ema = data.slice(0, period).reduce((acc, d) => acc + d.close, 0) / period;
  const res = [{ time: data[period - 1].time, value: +ema.toFixed(2) }];
  for (let i = period; i < data.length; i++) {
    ema = data[i].close * k + ema * (1 - k);
    res.push({ time: data[i].time, value: +ema.toFixed(2) });
  }
  return res;
}

function computeBB(data, period = 20, mult = 2) {
  const upper = [];
  const lower = [];
  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b.close, 0) / period;
    const std = Math.sqrt(slice.reduce((a, b) => a + (b.close - mean) ** 2, 0) / period);
    upper.push({ time: data[i].time, value: +(mean + mult * std).toFixed(2) });
    lower.push({ time: data[i].time, value: +(mean - mult * std).toFixed(2) });
  }
  return { upper, lower };
}

function computeVWAP(data) {
  let cumPV = 0;
  let cumV = 0;
  return data.map((d) => {
    const tp = (d.high + d.low + d.close) / 3;
    const vol = d.volume || 1;
    cumPV += tp * vol;
    cumV += vol;
    return { time: d.time, value: +(cumPV / cumV).toFixed(2) };
  });
}

export function OHLCChart({
  candles = [],
  intraday = false,
  loading = false,
  timeframe,
  onTimeframeChange
}) {
  const containerRef = useRef(null);
  const [indicators, setIndicators] = useState({});
  const [hovered, setHovered] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const normalized = useMemo(
    () => normalizeSeriesData(candles, intraday),
    [candles, intraday]
  );

  const latestBar = normalized[normalized.length - 1] || null;
  const formatDisplayTime = (t) => {
    if (typeof t === 'number') {
      return new Date(t * 1000).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }
    return String(t);
  };
  const displayBar = hovered || (latestBar ? { ...latestBar, time: formatDisplayTime(latestBar.time) } : null);

  const toggleIndicator = (key) => {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || normalized.length === 0) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height: el.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#ffffff' },
        textColor: '#6b5e57',
        fontFamily: 'General Sans, sans-serif',
        fontSize: 11
      },
      localization: {
        timeFormatter: (t) =>
          typeof t === 'number'
            ? new Date(t * 1000).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
              })
            : String(t)
      },
      grid: {
        vertLines: { color: 'rgba(24, 17, 16, 0.04)' },
        horzLines: { color: 'rgba(24, 17, 16, 0.05)' }
      },
      crosshair: {
        vertLine: { color: 'rgba(143, 74, 50, 0.35)', labelBackgroundColor: '#8f4a32' },
        horzLine: { color: 'rgba(143, 74, 50, 0.35)', labelBackgroundColor: '#8f4a32' }
      },
      rightPriceScale: {
        borderVisible: false,
        minimumWidth: 42,
        scaleMargins: { top: 0.08, bottom: 0.22 }
      },
      timeScale: {
        borderVisible: false,
        timeVisible: intraday,
        rightOffset: 2,
        fixRightEdge: true
      }
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#2e7d5b',
      downColor: '#c44536',
      borderVisible: false,
      wickUpColor: '#2e7d5b',
      wickDownColor: '#c44536'
    });
    candleSeries.setData(normalized);

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      lastValueVisible: false,
      priceLineVisible: false
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 }
    });
    volumeSeries.setData(
      normalized.map((d) => ({
        time: d.time,
        value: d.volume,
        color: d.close >= d.open ? 'rgba(46, 125, 91, 0.28)' : 'rgba(196, 69, 54, 0.28)'
      }))
    );

    const addLine = (pts, color, lineStyle = 0) => {
      if (!pts || pts.length === 0) return;
      const s = chart.addSeries(LineSeries, {
        color,
        lineWidth: 1.5,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: false
      });
      s.setData(pts);
    };

    if (indicators.sma20) addLine(computeSMA(normalized, 20), '#8f4a32');
    if (indicators.sma50) addLine(computeSMA(normalized, 50), '#2e7d5b');
    if (indicators.sma200) addLine(computeSMA(normalized, 200), '#6b5e57');
    if (indicators.ema20) addLine(computeEMA(normalized, 20), '#2563eb');
    if (indicators.ema50) addLine(computeEMA(normalized, 50), '#b4691e');
    if (indicators.vwap) addLine(computeVWAP(normalized), '#0284c7', 2);
    if (indicators.bb) {
      const bb = computeBB(normalized, 20, 2);
      addLine(bb.upper, 'rgba(124, 58, 237, 0.65)', 2);
      addLine(bb.lower, 'rgba(124, 58, 237, 0.65)', 2);
    }

    chart.timeScale().fitContent();

    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time || !param.seriesData) {
        setHovered(null);
        return;
      }
      const bar = param.seriesData.get(candleSeries);
      const volBar = param.seriesData.get(volumeSeries);
      if (bar) {
        setHovered({
          time: typeof param.time === 'number'
            ? new Date(param.time * 1000).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
            : String(param.time),
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
          volume: volBar?.value ?? 0
        });
      }
    });

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        chart.applyOptions({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [normalized, indicators, intraday, expanded]);

  return (
    <Card className={expanded ? 'fixed inset-2 z-50 flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(24,17,16,0.2)] sm:inset-6' : ''}>
      <CardHeader className="flex-col gap-3 border-b border-[rgba(24,17,16,0.05)] px-3 pt-4 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pt-6 sm:pb-4">
        <ChartTimeframeSelector value={timeframe} onChange={onTimeframeChange} />
        <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
          <TechnicalIndicatorSelector active={indicators} onToggle={toggleIndicator} />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Exit fullscreen chart' : 'Expand chart'}
            title={expanded ? 'Exit fullscreen' : 'Expand chart'}
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </CardHeader>

      <CardContent className={`px-2 pb-3 pt-3 sm:px-6 sm:pb-6 sm:pt-4 space-y-2.5 ${expanded ? 'flex-1 flex flex-col min-h-0' : ''}`}>
        {/* OHLC Crosshair Strip */}
        <div className="ds-num flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-subtle/50 px-3 py-2 text-[11px] sm:text-xs text-ink-secondary">
          {displayBar ? (
            <>
              <span className="text-ink-muted">{String(displayBar.time)}</span>
              <span>O ₹{fmt(displayBar.open)}</span>
              <span className="text-bull">H ₹{fmt(displayBar.high)}</span>
              <span className="text-bear">L ₹{fmt(displayBar.low)}</span>
              <span className="text-ink">C ₹{fmt(displayBar.close)}</span>
              <span>Vol {displayBar.volume ? Number(displayBar.volume).toLocaleString('en-IN') : '—'}</span>
            </>
          ) : (
            <span>Hover or touch chart to inspect OHLC</span>
          )}
        </div>

        {/* Lightweight Charts Canvas */}
        <div className={expanded ? 'flex-1 min-h-0 w-full' : 'h-[380px] w-full sm:h-[420px]'}>
          {loading ? (
            <Skeleton height="100%" />
          ) : normalized.length === 0 ? (
            <div className="flex h-full items-center justify-center rounded-2xl bg-subtle/40 text-xs text-ink-secondary">
              No OHLC candle data available for this timeframe.
            </div>
          ) : (
            <div ref={containerRef} className="h-full w-full" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
