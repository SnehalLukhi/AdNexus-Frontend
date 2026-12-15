import React from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import ScrollableChart from '../ui/ScrollableChart';
import {
  formatAxisMoney, yAxisWidthForValues, dateAxisProps, chartMargins,
} from '../../utils/chartAxis';
import useDashTheme, { dashChartColors } from './useDashTheme';

function money(v, currency = 'USD') {
  const sym = currency === 'INR' ? '₹' : '$';
  const n = parseFloat(v || 0);
  const sign = n < 0 ? '-' : '';
  return `${sign}${sym}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Tooltip: date, each series with its colour, then net (revenue − spend, both already on the chart). */
function DashTooltip({ active, payload, label, currency, colors }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload || {};
  const revenue = Number(row.revenue) || 0;
  const spend = Number(row.spend) || 0;
  const net = revenue - spend;
  return (
    <div className="ax-tip" role="tooltip">
      <div className="ax-tip-date">{String(label || '')}</div>
      <div className="ax-tip-row">
        <span className="ax-tip-key" style={{ background: colors.revenue }} />
        <span className="ax-tip-name">Revenue</span>
        <span className="ax-tip-val">{money(revenue, currency)}</span>
      </div>
      <div className="ax-tip-row">
        <span className="ax-tip-key" style={{ background: colors.spend }} />
        <span className="ax-tip-name">Ad spend</span>
        <span className="ax-tip-val">{money(spend, currency)}</span>
      </div>
      <div className="ax-tip-row ax-tip-total">
        <span className="ax-tip-name">Net</span>
        <span className={`ax-tip-val ${net < 0 ? 'is-neg' : 'is-pos'}`}>{money(net, currency)}</span>
      </div>
    </div>
  );
}

/**
 * Revenue vs Ad Spend — daily Revenue (area) against daily Ad Spend (line) on ONE shared money axis,
 * so the two read directly against each other. Data is exactly what the Dashboard already passes in
 * (revenue from the trend, spend from the real per-day /roi/summary breakdown) — never fabricated:
 * if daily spend isn't available the caller passes `unavailable` instead of `data`.
 */
export default function RevenueVsSpendChart({
  data = [],
  currency = 'USD',
  isNarrow = false,
  loading = false,
  unavailable = false,
  unavailableReason = 'Ad spend data is not available for this selection.',
}) {
  const dark = useDashTheme();
  const colors = dashChartColors(dark);
  const hasData = !unavailable && Array.isArray(data) && data.some((d) => Number(d.revenue) > 0 || Number(d.spend) > 0);
  const allValues = data.flatMap((d) => [Number(d.revenue) || 0, Number(d.spend) || 0]);
  const yWidth = yAxisWidthForValues(allValues, 'money', { isNarrow });
  const tick = { fill: colors.axis, fontSize: isNarrow ? 10 : 11 };

  return (
    <section className="ax-card ax-chart-card" aria-label="Revenue vs ad spend">
      <header className="ax-card-head">
        <h2 className="ax-card-title">Revenue vs ad spend</h2>
        <ul className="ax-legend" aria-label="Legend">
          <li><span className="ax-legend-key" style={{ background: colors.revenue }} />Revenue</li>
          <li><span className="ax-legend-key is-dash" style={{ borderColor: colors.spend }} />Ad spend</li>
        </ul>
      </header>
      {loading ? (
        <div className="ax-skel ax-skel-chart" />
      ) : !hasData ? (
        <p className="ax-empty-note" role="status">
          {unavailable ? unavailableReason : 'No revenue or spend recorded for this range yet.'}
        </p>
      ) : (
        <ScrollableChart pointCount={data.length} isNarrow={isNarrow} height={isNarrow ? 240 : 300}>
          <ComposedChart data={data} margin={chartMargins({ isNarrow, yWidth })}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="date" {...dateAxisProps(data.length, { isNarrow, dates: data.map((d) => d.date) })} tick={tick} tickLine={false} axisLine={false} />
            <YAxis
              tick={tick}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatAxisMoney(v, currency)}
              width={yWidth}
            />
            <Tooltip
              cursor={{ stroke: colors.cursor, strokeWidth: 1 }}
              content={<DashTooltip currency={currency} colors={colors} />}
              isAnimationActive={false}
            />
            <Area type="monotone" dataKey="revenue" name="Revenue" stroke={colors.revenue} strokeWidth={2} fill={colors.revenue} fillOpacity={dark ? 0.12 : 0.07} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: colors.revenue, fill: dark ? '#12151C' : '#FFFFFF' }} isAnimationActive={false} />
            <Line type="monotone" dataKey="spend" name="Ad spend" stroke={colors.spend} strokeWidth={1.75} strokeDasharray="5 4" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: colors.spend, fill: dark ? '#12151C' : '#FFFFFF' }} isAnimationActive={false} />
          </ComposedChart>
        </ScrollableChart>
      )}
    </section>
  );
}
