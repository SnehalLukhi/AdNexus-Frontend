import React from 'react';
import InfoTip from '../ui/InfoTip';
import DataFreshness from '../ui/DataFreshness';
import { ArrowUpRight, ArrowDownRight } from '../ui/Icon';
import { buildRoiSummaryGroups } from '../../utils/report/roiView';
import { SkeletonBlock } from '../ui/Skeleton';
import CountUp from '../ui/CountUp';

const PLAIN_LABELS = {
  spend: 'Ad spend',
  impressions: 'Impressions',
  clicks: 'Clicks',
  ctr: 'CTR',
  ecpm: 'eCPM',
  earn: 'Earnings',
  pSpend: 'Profit',
  roiSpend: 'ROI',
  other: 'Other expenses',
  pExp: 'Profit after expenses',
  roiExp: 'ROI after expenses',
};
const PLAIN_TITLES = {
  ads: { title: 'Ads', hint: null },
  roi: { title: 'Return', hint: null },
};

function DeltaLine({ change, compareLabel, loading }) {
  if (loading || change === undefined || change === null) return null;
  const n = Number(change);
  if (!Number.isFinite(n) || Math.abs(n) < 0.05) {
    return (
      <span className="gam-overview-delta is-flat">
        No change
        {compareLabel ? <span className="gam-overview-delta-vs"> {compareLabel}</span> : null}
      </span>
    );
  }
  const isDown = n < 0;
  return (
    <span className={`gam-overview-delta ${isDown ? 'down' : 'up'}`}>
      {isDown
        ? <ArrowDownRight size={12} strokeWidth={2} aria-hidden />
        : <ArrowUpRight size={12} strokeWidth={2} aria-hidden />}
      {' '}
      {Math.abs(n).toFixed(1)}%
      {compareLabel ? <span className="gam-overview-delta-vs"> {compareLabel}</span> : null}
    </span>
  );
}

/**
 * Grouped ROI KPI boards — Ads performance + ROI outcome (Dashboard-style).
 */
export default function RoiSummaryBoards({
  groups: customGroups = null,
  summary = {},
  deltas = {},
  compareLabel = '',
  loading = false,
  networkInfo = null,
  fetchedAt = null,
  showLive = true,
}) {
  const groups = (customGroups || buildRoiSummaryGroups(summary)).map((group) => ({
    ...group,
    ...(!customGroups && PLAIN_TITLES[group.id] ? PLAIN_TITLES[group.id] : {}),
    metrics: group.metrics.map((raw) => {
      const m = !customGroups && PLAIN_LABELS[raw.key] ? { ...raw, label: PLAIN_LABELS[raw.key] } : raw;
      if (m.key === 'spend') return { ...m, delta: deltas.adsSpend };
      if (m.key === 'earn') return { ...m, delta: deltas.earn };
      if (m.key === 'roiSpend') return { ...m, delta: deltas.roiSpendPercent };
      return m;
    }),
  }));

  return (
    <div className={`roi-kpi-boards${loading ? ' is-loading' : ''}`}>
      {showLive && (
        <DataFreshness networkInfo={networkInfo} fetchedAt={fetchedAt} compact onlyIssues />
      )}

      <div className="roi-kpi-boards-grid">
        {groups.map((group) => {
          const cols = Math.max(1, group.metrics.length);
          const dense = cols >= 6;
          return (
            <section
              key={group.id}
              className={`roi-kpi-board roi-kpi-board--${group.id}${dense ? ' is-dense' : ''}`}
              style={{ '--roi-kpi-cols': String(cols) }}
            >
              <header className="roi-kpi-board-head">
                <h3 className="roi-kpi-board-title">{group.title}</h3>
                {group.hint ? <span className="roi-kpi-board-hint">{group.hint}</span> : null}
              </header>
              <div className="roi-kpi-metrics">
                {group.metrics.map((m) => (
                  <div
                    key={m.key}
                    className={`roi-kpi-metric${m.emphasis ? ' is-emphasis' : ''}${m.tone ? ` tone-${m.tone}` : ''}`}
                  >
                    <span className="roi-kpi-label">
                      {m.label}
                    </span>
                    <span
                      className={`roi-kpi-value${m.valueTone ? ` is-${m.valueTone}` : ''}`}
                      title={!loading && m.title ? m.title : undefined}
                    >
                      {loading
                        ? <SkeletonBlock height={26} width={96} />
                        : <CountUp>{m.value}</CountUp>}
                    </span>
                    {'delta' in m ? (
                      <DeltaLine change={m.delta} compareLabel={compareLabel} loading={loading} />
                    ) : (
                      <span className="roi-kpi-spacer" aria-hidden />
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
