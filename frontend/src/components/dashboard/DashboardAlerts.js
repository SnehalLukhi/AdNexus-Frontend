import React from 'react';
import clsx from 'clsx';

/**
 * Important alerts — compact list of the few changes worth acting on (revenue / ROI drops and other
 * significant swings). Presentation only: the parent builds `items` from the existing period-compare
 * and ROI data; nothing is computed here.
 */
const ICON = { down: '▼', up: '▲', neutral: '•' };

export default function DashboardAlerts({ items = [], compareLabel = '', hasComparison = false, loading = false }) {
  return (
    <section className="ax-card ax-alerts" role="status" aria-label="Alerts">
      <header className="ax-card-head">
        <h2 className="ax-card-title">Alerts</h2>
        {!loading && items.length > 0
          ? <span className="ax-card-meta">{items.length} {compareLabel}</span>
          : (compareLabel ? <span className="ax-card-meta">{compareLabel}</span> : null)}
      </header>
      {loading ? (
        <div className="ax-skel-list" aria-busy="true">
          <span className="ax-skel" /><span className="ax-skel" /><span className="ax-skel" />
        </div>
      ) : items.length ? (
        <ul className="ax-alert-list">
          {items.map((item) => (
            <li key={item.id} className={clsx('ax-alert', `is-${item.tone || 'neutral'}`)}>
              <span className="ax-alert-icon" aria-hidden>{ICON[item.tone] || ICON.neutral}</span>
              <span className="ax-alert-text">{item.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ax-empty-note">
          {hasComparison
            ? 'No significant changes or risks in this period.'
            : 'Comparison data is not available for this range yet.'}
        </p>
      )}
    </section>
  );
}
