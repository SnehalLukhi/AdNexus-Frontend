import React from 'react';

function money(v, currency = 'USD') {
  const sym = currency === 'INR' ? '₹' : '$';
  const n = parseFloat(v || 0);
  return `${sym}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Top domains by revenue — ranked list from the existing charts.revenue domain-revenue data.
 * The bar under each row is that row's value relative to the top row.
 */
export default function TopDomainsByRevenue({
  rows = [],
  currency = 'USD',
  loading = false,
  limit = 5,
  title = 'Top domains',
  hint = 'by revenue',
  emptyText = 'No domain revenue recorded for this range.',
}) {
  const ranked = [...rows]
    .filter((r) => r && r.name)
    .sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0))
    .slice(0, limit);
  const max = Math.max(...ranked.map((r) => Math.abs(Number(r.value) || 0)), 0);

  return (
    <section className="ax-card" aria-label={`${title} ${hint}`.trim()}>
      <header className="ax-card-head">
        <h2 className="ax-card-title">{title}</h2>
        {hint ? <span className="ax-card-meta">{hint}</span> : null}
      </header>
      {loading ? (
        <div className="ax-skel ax-skel-block" />
      ) : !ranked.length ? (
        <p className="ax-empty-note" role="status">{emptyText}</p>
      ) : (
        <ol className="ax-rank">
          {ranked.map((row) => (
            <li key={row.name} className="ax-rank-row">
              <span className="ax-rank-name" title={row.name}>{row.name}</span>
              <span className="ax-rank-val">{money(row.value, currency)}</span>
              <span className="ax-rank-bar" aria-hidden>
                <i style={{ width: `${max > 0 ? Math.round((Math.abs(Number(row.value) || 0) / max) * 100) : 0}%` }} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
