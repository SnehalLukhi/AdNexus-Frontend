import React from 'react';

function money(v, currency = 'USD') {
  const sym = currency === 'INR' ? '₹' : '$';
  const n = parseFloat(v || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}${sym}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}


export default function TopAppsByProfit({
  rows = [],
  currency = 'USD',
  loading = false,
  unavailable = false,
  unavailableReason = 'App-level ROI data is not available for this selection.',
  limit = 5,
}) {
  const ranked = [...rows]
    .filter((r) => r && r.targetKey)
    .sort((a, b) => (Number(b.profit) || 0) - (Number(a.profit) || 0))
    .slice(0, limit);
  const max = Math.max(...ranked.map((r) => Math.abs(Number(r.profit) || 0)), 0);

  return (
    <section className="ax-card" aria-label="Top apps by profit">
      <header className="ax-card-head">
        <h2 className="ax-card-title">Top apps</h2>
        <span className="ax-card-meta">by profit</span>
      </header>
      {loading ? (
        <div className="ax-skel ax-skel-block" />
      ) : unavailable ? (
        <p className="ax-empty-note" role="status">{unavailableReason}</p>
      ) : !ranked.length ? (
        <p className="ax-empty-note" role="status">No app spend or earnings recorded for this range.</p>
      ) : (
        <ol className="ax-rank is-alt">
          {ranked.map((row) => {
            const negative = Number(row.profit) < 0;
            return (
              <li key={row.targetKey} className={`ax-rank-row${negative ? ' is-negative' : ''}`}>
                <span className="ax-rank-name" title={`${row.targetKey} — ${money(row.earn, currency)} earned · ${money(row.adsSpend, currency)} spent`}>
                  {row.targetKey}
                  <span className="ax-rank-sub">{money(row.earn, currency)} earned · {money(row.adsSpend, currency)} spent</span>
                </span>
                <span className="ax-rank-val">{money(row.profit, currency)}</span>
                <span className="ax-rank-bar" aria-hidden>
                  <i style={{ width: `${max > 0 ? Math.round((Math.abs(Number(row.profit) || 0) / max) * 100) : 0}%` }} />
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
