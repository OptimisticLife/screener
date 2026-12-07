/**
 * constants.js — Shared thresholds, pace archetypes, and Bayesian priors
 * for the BreezyTrade Conviction & Pace Intelligence Engine.
 */

export const PACE_TYPES = {
  SPIKE_FADE: 'SPIKE_FADE',
  WEEKLY_SWING: 'WEEKLY_SWING',
  TREND_RUNNER: 'TREND_RUNNER',
  CHOPPY_RANGE: 'CHOPPY_RANGE'
};

export const PACE_LABELS = {
  SPIKE_FADE: {
    label: 'Spike & Fade',
    shortLabel: 'Spike-Fade',
    guidance: 'Avoid chasing green spikes; buy range support and take profits fast (1–3d).'
  },
  WEEKLY_SWING: {
    label: 'Weekly Swing',
    shortLabel: 'Weekly Swing',
    guidance: 'Tends to dip for 4–6 sessions and rebound sharply in 3–5 sessions.'
  },
  TREND_RUNNER: {
    label: 'Trend Runner',
    shortLabel: 'Trend Runner',
    guidance: 'Smooth trend continuation; trail stop below EMA20 over 7–15 sessions.'
  },
  CHOPPY_RANGE: {
    label: 'Choppy Range',
    shortLabel: 'Choppy',
    guidance: 'High whipsaw risk; wait for high-volume breakout or deep support.'
  }
};

// Bayesian shrinkage prior for historical win-rate (avoids 2/2 = 100% illusion)
export const WIN_RATE_PRIOR = {
  alpha: 2.0, // prior wins
  beta: 1.0,  // prior losses (67% baseline)
  minSamplesForHighConviction: 4
};

// Hard gates required to cross > 7.0 conviction (targeting >= 80% reliability)
export const HIGH_CONVICTION_GATES = {
  minCalibratedWinRate: 70, // %
  minRiskReward: 1.75,
  maxChasingDayPctForSpikeFade: 4.0,
  capWhenGateFails: 6.9
};

export const ADVERSE_CATALYST_KEYWORDS = [
  'fraud', 'scam', 'investigation', 'raid', 'cbi', 'ed raid', 'sebi probe',
  'penalty', 'loss widens', 'q-on-q loss', 'downgraded', 'default', 'npa',
  'resigns', 'auditor resigns', 'restatement', 'sanction', 'insolvency',
  'bankruptcy', 'lawsuit', 'litigation', 'subpoena', 'pleads guilty'
];

export default {
  PACE_TYPES,
  PACE_LABELS,
  WIN_RATE_PRIOR,
  HIGH_CONVICTION_GATES,
  ADVERSE_CATALYST_KEYWORDS
};
