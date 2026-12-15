import React from 'react';
import clsx from 'clsx';
import InfoTip from '../ui/InfoTip';
import { pctChange } from '../../utils/periodCompare';

/**
 * Four-card business overview: Total Revenue, Total Ad Spend, Net Profit, ROI.
 * Revenue reuses the exact GAM overview summary field already used elsewhere on this page.
 * Spend/Profit/ROI come from the existing /roi/summary values (roiService.js), unchanged:
 * totalCost = adsSpend + otherExpenses, profit = earn - totalCost,
 * roiPercent = (earn - totalCost) / totalCost * 100.
 */

function moneyCompact(v, currency = 'USD') {
  const sym = currency === 'INR' ? '₹' : 'US$';
  const n = parseFloat(v);
  const sign = Number.isFinite(n) && n < 0 ? '-' : '';
  const abs = Math.abs(Number.isFinite(n) ? n : 0);
  return `${sign}${sym}${abs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function Delta({ change, loading, compareLabel, invert = false, isPoints = false }) {
  if (loading || change === undefined || change === null) return null;
  const n = Number(change);
  if (!Number.isFinite(n) || Math.abs(n) < 0.05) {
    return (
      <span className="ax-kpi-delta is-flat">
        No change{compareLabel ? <span className="ax-kpi-vs"> {compareLabel}</span> : null}
      </span>
    );
  }
  const isDown = n < 0;
  const magnitude = Math.abs(n).toFixed(1);
  const label = isPoints ? `${magnitude} pts` : `${magnitude}%`;
  // "invert" = lower is better (Spend): swap the colour, never the arrow direction.
  const tone = invert ? (isDown ? 'up' : 'down') : (isDown ? 'down' : 'up');
  return (
    <span className={`ax-kpi-delta is-${tone}`}>
      <span className="ax-kpi-chg">{isDown ? '▼' : '▲'} {label}</span>
      {compareLabel ? <span className="ax-kpi-vs"> {compareLabel}</span> : null}
    </span>
  );
}

/** Tiny trend line from real per-day values (no axes); hidden when there are fewer than 2 points. */
function Sparkline({ values, color }) {
  const pts = (values || []).map(Number).filter(Number.isFinite);
  if (pts.length < 2) return null;
  const mx = Math.max(...pts);
  const mn = Math.min(...pts);
  const span = mx - mn || 1;
  const d = pts.map((v, i) => `${((i / (pts.length - 1)) * 100).toFixed(2)},${(26 - ((v - mn) / span) * 22).toFixed(2)}`).join(' ');
  return (
    <svg className="ax-kpi-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
      <polyline points={d} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

function KpiTile({ kpi }) {
  const {
    label, value, hint, tipTerm, tipText, change, invert, isPoints,
    loading, negative, unavailable, compareLabel, spark, sparkColor,
  } = kpi;
  return (
    <div className={clsx('ax-kpi', unavailable && 'is-unavailable')}>
      <div className="ax-kpi-top">
        <span className="ax-kpi-label">{label}</span>
        <InfoTip term={tipTerm || label} text={tipText} title={label} />
      </div>
      <span className={clsx('ax-kpi-value', negative && 'is-negative')}>{value}</span>
      {hint ? <span className="ax-kpi-hint">{hint}</span> : null}
      <Delta change={change} loading={loading} compareLabel={compareLabel} invert={invert} isPoints={isPoints} />
      {!loading && !unavailable ? <Sparkline values={spark} color={sparkColor} /> : null}
    </div>
  );
}

export default function DashboardFinanceKpis({
  summary = {},
  currency = 'USD',
  loading = false,
  compareLabel = 'vs prior period',
  roiSummary = null,
  roiPrevSummary = null,
  roiLoading = false,
  roiUnavailable = false,
  roiUnavailableReason = 'Not available for this selection',
  revenueSeries = null,
  spendSeries = null,
}) {
  const hasRoi = !roiUnavailable && roiSummary != null;
  const totalCost = hasRoi ? Number(roiSummary.totalCost) || 0 : null;
  const zeroCost = hasRoi && totalCost <= 0;
  const hasPrev = hasRoi && roiPrevSummary != null;

  const spendDelta = hasPrev ? pctChange(roiSummary.totalCost, roiPrevSummary.totalCost) : null;
  const profitDelta = hasPrev ? pctChange(roiSummary.profit, roiPrevSummary.profit) : null;
  const roiPtsDelta = (hasPrev && roiSummary.roiPercent != null && roiPrevSummary.roiPercent != null)
    ? +(Number(roiSummary.roiPercent) - Number(roiPrevSummary.roiPercent)).toFixed(1)
    : null;

  const spin = loading ? <span className="ax-skel ax-skel-value" aria-label="Loading" /> : null;
  const roiSpin = roiLoading ? <span className="ax-skel ax-skel-value" aria-label="Loading">{' '}</span> : null;

  const cards = [
    {
      key: 'revenue',
      label: 'Total revenue',
      tipTerm: 'Total Revenue',
      value: loading ? spin : moneyCompact(summary.revenue ?? summary.selectRange, currency),
      spark: revenueSeries,
      sparkColor: 'var(--ax-s1)',
      change: summary.revenueChange ?? summary.selectRangeChange,
      loading,
    },
    {
      key: 'spend',
      label: 'Ad spend',
      tipTerm: 'Total Ad Spend',
      spark: spendSeries,
      sparkColor: 'var(--ax-s3)',
      value: !hasRoi ? '—' : (roiLoading ? roiSpin : moneyCompact(totalCost, currency)),
      change: spendDelta,
      invert: true,
      tipText: 'Google Ads spend plus other recorded expenses for this period.',
      hint: !hasRoi ? roiUnavailableReason : undefined,
      loading: roiLoading,
      unavailable: !hasRoi,
    },
    {
      key: 'profit',
      label: 'Net profit',
      value: !hasRoi
        ? '—'
        : (zeroCost ? '—' : (roiLoading ? roiSpin : moneyCompact(roiSummary.profit, currency))),
      change: profitDelta,
      tipTerm: 'Net Profit',
      hint: !hasRoi ? roiUnavailableReason : (zeroCost ? 'No spend recorded this period' : undefined),
      negative: hasRoi && !zeroCost && Number(roiSummary.profit) < 0,
      loading: roiLoading,
      unavailable: !hasRoi,
    },
    {
      key: 'roi',
      label: 'ROI',
      value: !hasRoi
        ? '—'
        : (zeroCost || roiSummary.roiPercent == null ? '—' : (roiLoading ? roiSpin : `${Number(roiSummary.roiPercent).toFixed(1)}%`)),
      change: roiPtsDelta,
      isPoints: true,
      tipTerm: 'ROI',
      hint: !hasRoi
        ? roiUnavailableReason
        : (zeroCost ? 'No spend recorded this period' : undefined),
      negative: hasRoi && !zeroCost && roiSummary.roiPercent != null && Number(roiSummary.roiPercent) < 0,
      loading: roiLoading,
      unavailable: !hasRoi,
    },
  ];

  return (
    <div className={clsx('ax-kpis', (loading || roiLoading) && 'is-loading')} aria-label="Key metrics">
      {cards.map((k) => <KpiTile key={k.key} kpi={{ ...k, compareLabel }} />)}
    </div>
  );
}
