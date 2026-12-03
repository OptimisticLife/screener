import React from 'react';

/**
 * Modern Semi-Circular Radial Arc Gauge Meter (Reference: Purple/Teal Arc Meter Design)
 * @param {number} score - Score value (e.g. 7 or 8.5 or 80)
 * @param {string} tier - Tier label (e.g. 'High Confidence', 'Stable State')
 * @param {string} subtitle - Subtitle (e.g. "Keep going — you're on track")
 */
export function RatingArcMeter({ score = 7.5, maxScore = 10, tier = 'Stable State', subtitle }) {
  // Normalize percentage 0 to 100
  const normalizedScore = score > 10 ? score : (score / maxScore) * 100;
  const pct = Math.min(100, Math.max(0, normalizedScore));

  // Determine theme colors based on score
  let gradientId = 'gaugeGradientPurple';
  let primaryColor = '#8B5CF6'; // Purple
  let stateTitle = tier || 'Stable State';
  let subText = subtitle || "Keep going — you're on track";

  if (pct >= 75) {
    gradientId = 'gaugeGradientGreen';
    primaryColor = '#10B981'; // Mint Green
    if (!tier || tier === 'Stable State') stateTitle = 'Strong Technical State';
    if (!subtitle) subText = 'High momentum — technical alignment is on track';
  } else if (pct >= 55) {
    gradientId = 'gaugeGradientPurple';
    primaryColor = '#8B5CF6'; // Purple
    if (!tier) stateTitle = 'Stable State';
    if (!subtitle) subText = "Keep going — you're on track";
  } else {
    gradientId = 'gaugeGradientAmber';
    primaryColor = '#F59E0B'; // Amber
    if (!tier) stateTitle = 'Consolidation Watch';
    if (!subtitle) subText = 'Waiting for volume breakout confirmation';
  }

  // SVG Geometry parameters (Semi-circle from 180° to 0°)
  const r = 68;
  const cx = 95;
  const cy = 90;
  const strokeWidth = 14;
  const arcLength = Math.PI * r; // ~213.63
  const strokeDashoffset = arcLength * (1 - pct / 100);

  // Calculate needle pin coordinates at the current score angle
  const angleRad = Math.PI * (1 - pct / 100); // from PI (left) to 0 (right)
  const pinX = cx + r * Math.cos(angleRad);
  const pinY = cy - r * Math.sin(angleRad);

  return (
    <div className="radial-arc-meter-card">
      <div className="arc-gauge-viewport">
        <svg
          viewBox="0 0 190 115"
          className="arc-gauge-svg"
          aria-hidden="true"
        >
          <defs>
            {/* Purple / Indigo Gradient */}
            <linearGradient id="gaugeGradientPurple" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="1" />
            </linearGradient>

            {/* Green / Mint Gradient */}
            <linearGradient id="gaugeGradientGreen" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#10B981" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#059669" stopOpacity="1" />
            </linearGradient>

            {/* Amber / Peach Gradient */}
            <linearGradient id="gaugeGradientAmber" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="1" />
            </linearGradient>

            {/* Soft Outer Glow Filter */}
            <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background Track Arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="var(--bg-soft)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Subdued Tick Marks */}
          {[0, 0.25, 0.5, 0.75, 1].map((fraction, i) => {
            const rad = Math.PI * (1 - fraction);
            const x1 = cx + (r - strokeWidth / 2 - 2) * Math.cos(rad);
            const y1 = cy - (r - strokeWidth / 2 - 2) * Math.sin(rad);
            const x2 = cx + (r + strokeWidth / 2 + 2) * Math.cos(rad);
            const y2 = cy - (r + strokeWidth / 2 + 2) * Math.sin(rad);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border)"
                strokeWidth={1.5}
                strokeLinecap="round"
                opacity={0.6}
              />
            );
          })}

          {/* Animated Glowing Progress Arc */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={arcLength}
            strokeDashoffset={strokeDashoffset}
            filter="url(#arcGlow)"
            style={{
              transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          />

          {/* Needle Pin Marker */}
          <circle
            cx={pinX}
            cy={pinY}
            r={5}
            fill="#FFFFFF"
            stroke={primaryColor}
            strokeWidth={2.5}
            style={{
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))',
              transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          />
        </svg>

        {/* Center Score Metric Value */}
        <div className="arc-gauge-center">
          <div className="arc-gauge-score">
            {Math.round(normalizedScore)}
          </div>
        </div>
      </div>

      {/* State & Motivational Subtitle */}
      <div className="arc-gauge-meta">
        <h4 className="arc-gauge-title" style={{ color: 'var(--text-primary)' }}>
          {stateTitle}
        </h4>
        <p className="arc-gauge-subtitle">
          {subText}
        </p>
      </div>
    </div>
  );
}
