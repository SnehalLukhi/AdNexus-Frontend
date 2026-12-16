/**
 * Soft analytics chart tokens — follow active light/dark theme CSS vars.
 */

import { isDarkTheme } from '../theme';
import './chartMotion';

/* Design-system series: indigo first, then sky, amber, slate. Green/red stay reserved for gains and losses. */
export const CHART_COLORS = [
  '#2563EB',
  '#0EA5E9',
  '#F59E0B',
  '#94A3B8',
  '#8B5CF6',
  '#64748B',
];

export const CHART_SERIES = {
  primary: '#2563EB',
  secondary: '#0EA5E9',
  accent: '#F59E0B',
  danger: '#E11D48',
  muted: '#94A3B8',
};

function cssVar(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function readThemeTokens() {
  const dark = isDarkTheme();
  return {
    gridStroke: cssVar('--chart-grid', dark ? '#22262E' : '#E9ECF2'),
    axisFill: cssVar('--chart-axis', dark ? '#8A8F9E' : '#737B8C'),
    tipBorder: cssVar('--chart-tip-border', dark ? '#3A3F4C' : '#E9ECF2'),
    tipBg: cssVar('--chart-tip-bg', dark ? '#1A1D24' : '#FFFFFF'),
    tipShadow: dark
      ? '0 8px 24px rgba(0, 0, 0, 0.4)'
      : '0 8px 24px rgba(15, 23, 42, 0.10)',
    tipColor: cssVar('--chart-tip-text', dark ? '#F0F1F4' : '#202938'),
  };
}

export const CHART_GRID = {
  get stroke() {
    return readThemeTokens().gridStroke;
  },
  strokeDasharray: '3 4',
};

export const CHART_AXIS_TICK = {
  fontSize: 11,
  get fill() {
    return readThemeTokens().axisFill;
  },
};

export const CHART_TOOLTIP_STYLE = {
  fontSize: 12,
  borderRadius: 12,
  padding: '10px 12px',
  get border() {
    return `1px solid ${readThemeTokens().tipBorder}`;
  },
  get background() {
    return readThemeTokens().tipBg;
  },
  get boxShadow() {
    return readThemeTokens().tipShadow;
  },
  get color() {
    return readThemeTokens().tipColor;
  },
};

export function softGradientStops(color, idPrefix = 'grad') {
  return {
    id: idPrefix,
    color,
    topOpacity: 0.16,
    bottomOpacity: 0.03,
  };
}
