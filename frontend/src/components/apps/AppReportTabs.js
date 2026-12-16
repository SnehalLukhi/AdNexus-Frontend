import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Cell, ComposedChart, Line, LineChart,
} from 'recharts';
import { Wallet, Receipt, Globe2, BarChart3, TrendingUp, CalendarRange, Megaphone, Hammer, RefreshCw } from 'lucide-react';
import { StatusBadge, fmtInr, fmtUsd, fmtNum, fmtPct, fmtRatio } from './AppsShared';
import { SectionCard } from './AppReportSections';
import { CHART_GRID, CHART_AXIS_TICK, CHART_TOOLTIP_STYLE, CHART_SERIES } from '../../utils/chartTheme';
import CountUp from '../ui/CountUp';

const axisInr = (v) => {
  const n = Math.abs(v);
  if (n >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (n >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (n >= 1e3) return `₹${(v / 1e3).toFixed(0)}k`;
  return `₹${Math.round(v)}`;
};
const signedInr = (n) => `${n < 0 ? '−' : '+'}₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;

function Section({ title, right, icon, help, children }) {
  return <SectionCard icon={icon} title={title} help={help} right={right}>{children}</SectionCard>;
}

function Table({ head, children }) {
  return (
    <div className="ar-ledger-scroll">
      <table className="ar-table">
        <thead><tr>{head.map(([label, left]) => <th key={label} className={left ? 'left' : ''}>{label}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ─── Accounts ───────────────────────────────────────────────────────────────

export function AccountsTab({ report, rangeLabel, spanLabel }) {
  return (
    <>
      <Section icon={Wallet} help="Where this app's revenue is earned, per account." title={`Revenue accounts · ${rangeLabel}`} right={<span className="ar-muted">{spanLabel}</span>}>
        <Table head={[['Type', true], ['Account', true], ['Status', true], ['Gross $'], ['Share'], ['Deduction $'], ['Net income ₹']]}>
          {report.accountRows.map((a) => (
            <tr key={a.name}>
              <td className="left"><span className="ar-kind">{a.kind}</span></td>
              <td className="left"><b>{a.name}</b><small className="ar-sub">{a.sub}</small></td>
              <td className="left"><StatusBadge status={a.status} /></td>
              <td className="ar-mono">{fmtUsd(a.gross)}</td>
              <td><span className="apps-bar" style={{ width: Math.max(4, a.share * 1.2) }} />{fmtPct(a.share)}</td>
              <td className="ar-mono ar-muted">{fmtUsd(a.deduction)}</td>
              <td>{fmtInr(a.netInr)}</td>
            </tr>
          ))}
        </Table>
      </Section>
      <Section icon={Receipt} help="Where the ad money is spent, per platform." title={`Ad spend accounts · ${rangeLabel}`}>
        <Table head={[['Platform', true], ['Account', true], ['Share of spend'], ['Ad expense ₹'], ['GST ₹'], ['Total cost ₹']]}>
          {report.adAccountRows.map((a) => (
            <tr key={a.platform}>
              <td className="left"><b>{a.platform}</b></td>
              <td className="left ar-mono">{a.ref}</td>
              <td>{fmtPct(a.share)}</td>
              <td>{fmtInr(a.adExp)}</td>
              <td>{fmtInr(a.gst)}</td>
              <td>{fmtInr(a.total)}</td>
            </tr>
          ))}
        </Table>
      </Section>
    </>
  );
}

// ─── Countries ──────────────────────────────────────────────────────────────

export function CountriesTab({ detail, rangeLabel, spanLabel }) {
  return (
    <>
      <Section icon={Globe2} help="Which countries bring in the most revenue." title={`Revenue by country · ${rangeLabel}`} right={<span className="ar-muted">{spanLabel}</span>}>
        <div style={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={detail.countries} layout="vertical" margin={{ top: 8, right: 16, left: 24, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID} horizontal={false} />
              <XAxis type="number" tick={CHART_AXIS_TICK} tickFormatter={axisInr} />
              <YAxis type="category" dataKey="country" tick={CHART_AXIS_TICK} width={96} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => fmtInr(v)} />
              <Bar dataKey="revenueInr" name="Revenue" fill={CHART_SERIES.primary} radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <Section icon={BarChart3} help="Revenue, expense and profit for each country." title="Country-wise performance">
        <Table head={[['Country', true], ['Revenue INR'], ['Revenue USD'], ['Expense'], ['Net profit'], ['ROAS'], ['Impressions'], ['eCPM'], ['Share']]}>
          {detail.countries.map((c) => (
            <tr key={c.code}>
              <td className="left">{c.country} <small className="ar-sub" style={{ display: 'inline' }}>({c.code})</small></td>
              <td>{fmtInr(c.revenueInr)}</td>
              <td className="ar-mono">{fmtUsd(c.revenueUsd)}</td>
              <td>{fmtInr(c.expense)}</td>
              <td className={c.profit < 0 ? 'ar-neg' : 'ar-pos'}>{signedInr(c.profit)}</td>
              <td>{fmtRatio(c.roas)}</td>
              <td>{fmtNum(c.impressions)}</td>
              <td className="ar-mono">{fmtUsd(c.ecpm)}</td>
              <td><span className="apps-bar" style={{ width: Math.max(4, c.share * 1.2) }} />{fmtPct(c.share)}</td>
            </tr>
          ))}
        </Table>
      </Section>
    </>
  );
}

// ─── Projection ─────────────────────────────────────────────────────────────

export function ProjectionTab({ projection }) {
  const p = projection;
  return (
    <>
      <p className="ar-note ar-note--top">
        Projection uses the last 7 days as the run-rate for the rest of {p.monthKey}, and the last 30 days for the next
        months. It is independent of the date filter and is a rough guide, not a promise.
      </p>
      <div className="ar-kpis">
        {[
          ['Month to date', p.mtd],
          ['Run-rate / day (last 7d)', p.runRate],
          [`Projected ${p.monthKey} end`, p.projectedEnd],
        ].map(([label, v]) => (
          <div key={label} className="ar-card ar-kpi">
            <div className="ar-eyebrow">{label}</div>
            <div className={`ar-kpi-val ${v.profit < 0 ? 'ar-neg' : 'ar-pos'}`}><CountUp>{signedInr(v.profit)}</CountUp></div>
            <div className="ar-kpi-sub">revenue {fmtInr(v.revenue)} · expense {fmtInr(v.expense)}</div>
          </div>
        ))}
        <div className="ar-card ar-kpi">
          <div className="ar-eyebrow">Days left this month</div>
          <div className="ar-kpi-val"><CountUp>{p.daysLeft}</CountUp></div>
          <div className="ar-kpi-sub">projected days are shown lighter in the chart</div>
        </div>
      </div>
      <Section icon={TrendingUp} help="Lighter bars are projected days." title={`Profit by day · ${p.monthKey} (actual + projected)`}>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={p.chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID} vertical={false} />
              <XAxis dataKey="label" tick={CHART_AXIS_TICK} interval="preserveStartEnd" />
              <YAxis tick={CHART_AXIS_TICK} tickFormatter={axisInr} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => fmtInr(v)} />
              <Legend />
              <Bar dataKey="profit" name="Profit ₹" radius={[3, 3, 0, 0]}>
                {p.chart.map((r) => (
                  <Cell key={r.label} fill={r.profit < 0 ? CHART_SERIES.danger : CHART_SERIES.secondary} fillOpacity={r.projected ? 0.4 : 1} />
                ))}
              </Bar>
              <Line type="monotone" dataKey="revenue" name="Revenue ₹" stroke={CHART_SERIES.primary} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <Section icon={CalendarRange} help="Estimated from the last 30 days." title="Next 3 months (run-rate projection)">
        <Table head={[['Month', true], ['Revenue ₹'], ['Expense ₹'], ['Profit ₹'], ['ROAS']]}>
          {p.nextMonths.map((m) => (
            <tr key={m.month}>
              <td className="left ar-mono">{m.month}</td>
              <td>{fmtInr(m.revenue)}</td>
              <td>{fmtInr(m.expense)}</td>
              <td className={m.profit < 0 ? 'ar-neg' : 'ar-pos'}>{signedInr(m.profit)}</td>
              <td>{fmtRatio(m.roas)}</td>
            </tr>
          ))}
        </Table>
      </Section>
    </>
  );
}

// ─── Campaign building ──────────────────────────────────────────────────────

const PLATFORMS = ['Google Ads', 'Meta Ads'];
const COUNTRIES = ['United States', 'India', 'United Kingdom', 'Germany', 'Brazil', 'Indonesia', 'Canada', 'Australia'];

const CHART_DAYS = [14, 30, 90];

const ddmmyyyy = (d) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
const daysAgo = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
const jit = (seed) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
const strSeed = (str) => [...String(str)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 100003, 7);
const money = (n) => (n ? fmtInr(n) : '₹0');
const dash = <span className="ar-dash">—</span>;

// Added campaigns and on/off toggles are kept in the browser (localStorage) until a backend exists.
function useStored(key, initial) {
  const [val, setVal] = useState(() => {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : initial; } catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage full/blocked */ }
  }, [key, val]);
  return [val, setVal];
}

export function CampaignsTab({ campaigns, appName, detail, rangeInfo }) {
  // drafts / status toggles live in component state only (session) — nothing is saved anywhere
  const [drafts, setDrafts] = useStored(`adnexus.campaignDrafts:${detail?.id}`, []);
  const [showForm, setShowForm] = useState(false);
  const [chartDays, setChartDays] = useState(14);
  const [account, setAccount] = useState('all');
  const [paused, setPaused] = useStored(`adnexus.campaignPaused:${detail?.id}`, {});
  const [spin, setSpin] = useState(false);
  const [form, setForm] = useState({
    name: '', platform: PLATFORMS[0], country: COUNTRIES[0], budget: '',
  });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  // the page's own date filter drives this tab — no second period bar here
  const per = { days: Math.max(1, rangeInfo.days), label: rangeInfo.label };

  const appNo = String(detail?.id || 'APP-100').replace('APP-', '');
  const googleOnly = campaigns.filter((c) => c.platform === 'Google Ads');
  const base = googleOnly.length ? googleOnly : campaigns;

  // Google Ads accounts running this app (mock): campaigns are split between up to two accounts
  const accounts = useMemo(() => {
    const n = base.length > 3 ? 2 : 1;
    return Array.from({ length: n }, (_, k) => {
      const cid = `${330 + k * 117}-${590 + k * 41}-${8362 - k * 1111}`;
      return { id: cid, name: `FF #${Number(appNo) + k} ${appName}`, cid };
    });
  }, [base.length, appNo, appName]);

  const rows = useMemo(() => base.map((c, i) => {
    const acc = accounts[i % accounts.length];
    const seed = strSeed(c.id);
    const target = 30 + Math.round(jit(seed) * 40) / 1;
    const isOn = c.status === 'Active' && !paused[c.id];
    // daily numbers are driven by the campaign's daily budget
    const spend = isOn ? c.spend : c.spend * 0.2;
    const dailySpend = c.spend / per.days;
    const convValue = spend * (c.roas || 1) * (0.7 + jit(seed + 2) * 0.3);
    const conversions = Math.round(spend / (c.cpi || 20));
    const realRev = isOn ? c.revenue : c.revenue * 0.2;
    return {
      ...c, acc, isOn, target, spend, convValue, conversions, realRev,
      cpc: conversions ? spend / conversions : 0,
      vc: spend ? convValue / spend : 0,
      spark: Array.from({ length: 14 }, (_, d) => ({ d, v: dailySpend * (0.6 + jit(seed + d * 3) * 0.8) })),
    };
  }), [base, accounts, per.days, paused]);

  const shown = account === 'all' ? rows : rows.filter((r) => r.acc.cid === account);
  const tot = shown.reduce((s, r) => ({
    spend: s.spend + r.spend, conv: s.conv + r.convValue, n: s.n + r.conversions, rev: s.rev + r.realRev,
  }), { spend: 0, conv: 0, n: 0, rev: 0 });
  const profit = tot.rev - tot.spend * 1.18;

  const series = useMemo(() => {
    const dailyCost = shown.reduce((s, r) => s + r.spend / per.days, 0);
    const dailyConv = shown.reduce((s, r) => s + r.convValue / per.days, 0);
    const dailyRev = shown.reduce((s, r) => s + r.realRev / per.days, 0);
    return Array.from({ length: chartDays }, (_, k) => {
      const age = chartDays - 1 - k; // days ago (0 = today)
      const j = 0.7 + jit(strSeed(appName) + age * 7 + 1) * 0.6;
      const settle = age < 2 ? 0.35 + age * 0.3 : 1; // recent days keep growing
      const cost = dailyCost * j;
      const conv = dailyConv * j * settle;
      return {
        date: daysAgo(age), label: ddmmyyyy(daysAgo(age)).slice(0, 5),
        cost: Math.round(cost), conversions: Math.round((cost / 24) * settle),
        convValue: Math.round(conv), estimate: Math.round(dailyConv * j - conv),
        arrived: Math.round(conv), complete: Math.round(dailyConv * j),
        rev: Math.round(dailyRev * j),
      };
    });
  }, [shown, per.days, chartDays, appName]);

  const refresh = () => { setSpin(true); setTimeout(() => setSpin(false), 600); };

  const add = (e) => {
    e.preventDefault();
    const budget = Number(form.budget);
    if (!form.name.trim()) { setErr('Enter a campaign name.'); return; }
    if (!Number.isFinite(budget) || budget <= 0) { setErr('Enter a daily budget greater than 0.'); return; }
    setErr('');
    setDrafts((d) => [...d, {
      id: `draft-${Date.now()}`, name: form.name.trim(), platform: form.platform, country: form.country, budget,
    }]);
    setForm({
      name: '', platform: PLATFORMS[0], country: COUNTRIES[0], budget: '',
    });
  };

  const gridTh = 'ar-camp-th';

  return (
    <>
      <section className="ar-card ar-camp-bar">
        <div className="ar-camp-accts">
          <button type="button" className={`ar-camp-chip${account === 'all' ? ' is-on' : ''}`} onClick={() => setAccount('all')}>
            <small>ALL</small> All accounts
          </button>
          {accounts.length > 1 && accounts.map((a) => (
            <button key={a.cid} type="button" className={`ar-camp-chip${account === a.cid ? ' is-on' : ''}`} onClick={() => setAccount(a.cid)}>
              {a.name}
            </button>
          ))}
        </div>
        <div className="ar-camp-actions">
          <button type="button" className="ar-camp-new" onClick={() => setShowForm((v) => !v)}>+ New campaign</button>
          <button type="button" className="ar-camp-refresh" onClick={refresh}>
            <RefreshCw size={13} className={spin ? 'is-spinning' : ''} aria-hidden /> Refresh
          </button>
        </div>
      </section>

      {showForm && (
        <Section icon={Hammer} help="Fill in the form to add a campaign (saved in this browser)." title={`Build a campaign for ${appName}`}>
          <form className="ar-form" onSubmit={add}>
            <label>Campaign name<input type="text" value={form.name} onChange={set('name')} placeholder="e.g. Holiday push · US" /></label>
            <label>Platform
              <select value={form.platform} onChange={set('platform')}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label>Country
              <select value={form.country} onChange={set('country')}>{COUNTRIES.map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label>Daily budget ₹<input type="number" min="1" value={form.budget} onChange={set('budget')} placeholder="1500" /></label>
            <button type="submit" className="ar-refresh">Add draft campaign</button>
          </form>
          {err ? <p className="ar-note ar-neg">{err}</p> : null}
          <p className="ar-note">Added campaigns are saved in this browser only (mock) — nothing is sent to Google Ads or Meta.</p>
        </Section>
      )}

      <div className="ar-camp-kpis">
        <div className="ar-card ar-camp-kpi"><div className="ar-eyebrow"><i className="ar-tag ar-tag--g">GOOGLE</i> COST</div><div className="ar-camp-val">{money(tot.spend)}</div><div className="ar-kpi-sub">{per.label.toLowerCase()} · {fmtNum(tot.n)} conversions</div></div>
        <div className="ar-card ar-camp-kpi"><div className="ar-eyebrow"><i className="ar-tag ar-tag--g">GOOGLE</i> CONV. VALUE</div><div className="ar-camp-val">{tot.conv ? money(tot.conv) : '—'}</div><div className="ar-kpi-sub">value ÷ cost {tot.spend ? fmtRatio(tot.conv / tot.spend) : '—'}</div></div>
        <div className="ar-card ar-camp-kpi"><div className="ar-eyebrow"><i className="ar-tag ar-tag--g">GOOGLE</i> COST / CONV.</div><div className="ar-camp-val">{tot.n ? money(tot.spend / tot.n) : '—'}</div><div className="ar-kpi-sub">{fmtNum(tot.n)} conversions</div></div>
        <div className="ar-card ar-camp-kpi"><div className="ar-eyebrow"><i className="ar-tag ar-tag--r">REAL</i> REVENUE</div><div className="ar-camp-val">{tot.rev ? money(tot.rev) : '—'}</div><div className="ar-kpi-sub">AdMob + AdX + in-app · ROAS {tot.spend ? fmtRatio(tot.rev / tot.spend) : '—'}</div></div>
        <div className="ar-card ar-camp-kpi"><div className="ar-eyebrow"><i className="ar-tag ar-tag--r">REAL</i> PROFIT</div><div className={`ar-camp-val ${profit < 0 ? 'ar-neg' : 'ar-pos'}`}>{tot.rev ? signedInr(profit) : '—'}</div><div className="ar-kpi-sub">after spend + GST</div></div>
      </div>

      <SectionCard
        icon={Megaphone}
        title="Accounts running this app"
        help={`${accounts.length} ${accounts.length === 1 ? 'account' : 'accounts'} · tap one to open it`}
      >
        <div className="ar-camp-acc-grid">
          {accounts.map((a) => {
            const mine = rows.filter((r) => r.acc.cid === a.cid);
            const spend = mine.reduce((s, r) => s + r.spend, 0);
            const conv = mine.reduce((s, r) => s + r.convValue, 0);
            const rev = mine.reduce((s, r) => s + r.realRev, 0);
            return (
              <button key={a.cid} type="button" className={`ar-camp-acc${account === a.cid ? ' is-on' : ''}`} onClick={() => setAccount(account === a.cid ? 'all' : a.cid)}>
                <b>{a.name}</b>
                <span className="ar-mono ar-muted">{a.cid} · INR</span>
                <div className="ar-camp-acc-nums">
                  <div><small>COST</small><b>{money(spend)}</b></div>
                  <div><small>VALUE / COST</small><b>{spend ? fmtRatio(conv / spend) : '—'}</b></div>
                  <div><small>REAL ROAS</small><b>{spend ? fmtRatio(rev / spend) : '—'}</b></div>
                </div>
                <span className="ar-muted">{mine.length} {mine.length === 1 ? 'campaign' : 'campaigns'}</span>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard icon={Megaphone} title="All campaigns" help={`${account === 'all' ? 'every account' : 'selected account'} · ${per.label.toLowerCase()}`}>
        <div className="ar-ledger-scroll">
          <table className="ar-table ar-camp-table">
            <thead>
              <tr>
                <th rowSpan={2} className="left">Campaign</th>
                <th rowSpan={2}>Budget</th>
                <th rowSpan={2}>Status</th>
                <th rowSpan={2}>Target</th>
                <th colSpan={5} className="ar-camp-group">Google Ads · {per.label.toLowerCase()}</th>
                <th rowSpan={2}>Spend · 14 d</th>
              </tr>
              <tr>
                <th className={gridTh}>Cost</th><th className={gridTh}>Conv. value</th><th className={gridTh}>Conv. value / cost</th><th className={gridTh}>Cost / conv.</th><th className={gridTh}>Conversions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td className="left">
                    <b className="ar-camp-name">{r.name}</b>
                    <small className="ar-sub">{r.acc.name} · {r.acc.cid}</small>
                  </td>
                  <td className="ar-mono">{fmtInr(r.budget)} <span className="ar-muted">/day</span></td>
                  <td>
                    <button type="button" className={`ar-toggle${r.isOn ? ' is-on' : ''}`} onClick={() => setPaused((p) => ({ ...p, [r.id]: r.isOn }))} aria-pressed={r.isOn} aria-label={r.isOn ? 'Pause campaign' : 'Enable campaign'}><i /></button>
                    <span className={`ar-camp-status${r.isOn ? ' is-on' : ''}`}>{r.isOn ? 'Enabled' : 'Paused'}</span>
                  </td>
                  <td className="ar-mono">{r.target.toFixed(2)}%</td>
                  <td className="ar-mono">{money(r.spend)}</td>
                  <td className="ar-mono">{r.convValue ? money(r.convValue) : dash}</td>
                  <td className="ar-mono">{r.convValue ? fmtRatio(r.vc) : dash}</td>
                  <td className="ar-mono">{r.conversions ? money(r.cpc) : dash}</td>
                  <td className="ar-mono">{r.conversions}</td>
                  <td>
                    <ResponsiveContainer width={96} height={26}>
                      <LineChart data={r.spark}><Line type="monotone" dataKey="v" stroke="#f97316" strokeWidth={1.5} dot={false} isAnimationActive={false} /></LineChart>
                    </ResponsiveContainer>
                  </td>
                </tr>
              ))}
              {drafts.map((c) => (
                <tr key={c.id} className="is-draft">
                  <td className="left"><b>{c.name}</b><small className="ar-sub">{c.platform} · {c.country}</small></td>
                  <td className="ar-mono">{fmtInr(c.budget)} <span className="ar-muted">/day</span></td>
                  <td><span className="apps-badge apps-badge--signal-optimize">Draft</span></td>
                  <td>{dash}</td><td>{dash}</td><td>{dash}</td><td>{dash}</td><td>{dash}</td><td>{dash}</td><td>{dash}</td>
                </tr>
              ))}
              <tr className="is-total">
                <td className="left" colSpan={4}>Total · {shown.length + drafts.length} {shown.length + drafts.length === 1 ? 'campaign' : 'campaigns'}</td>
                <td className="ar-mono">{money(tot.spend)}</td>
                <td className="ar-mono">{tot.conv ? money(tot.conv) : dash}</td>
                <td className="ar-mono">{tot.spend ? fmtRatio(tot.conv / tot.spend) : dash}</td>
                <td className="ar-mono">{tot.n ? money(tot.spend / tot.n) : dash}</td>
                <td className="ar-mono">{tot.n}</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
        <p className="ar-note">Google Ads columns are Google's own numbers. Real money = this app's AdMob + AdX + in-app revenue, shared among its campaigns by spend. Added campaigns are saved in this browser only (mock) — nothing is sent to Google Ads.</p>
      </SectionCard>

      <SectionCard
        icon={BarChart3}
        title="Conversion value by date"
        help="Google books value on the day of the click, so recent days keep growing"
        right={(
          <div className="apps-segment" role="group" aria-label="Chart range">
            {CHART_DAYS.map((d) => <button key={d} type="button" className={chartDays === d ? 'is-active' : ''} onClick={() => setChartDays(d)}>{d} days</button>)}
          </div>
        )}
      >
        <div className="ar-chart-box" style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid {...CHART_GRID} vertical={false} />
              <XAxis dataKey="label" tick={CHART_AXIS_TICK} interval="preserveStartEnd" />
              <YAxis tick={CHART_AXIS_TICK} tickFormatter={axisInr} width={52} />
              <Tooltip contentStyle={CHART_TOOLTIP_STYLE} formatter={(v) => fmtInr(v)} />
              <Legend />
              <Bar dataKey="cost" name="Cost" fill="#f97316" radius={[3, 3, 0, 0]} />
              <Bar dataKey="convValue" name="Conv. value (Google)" fill="#2563eb" radius={[3, 3, 0, 0]} />
              <Bar dataKey="estimate" name="Value still to arrive (estimate)" fill="#c4b5fd" radius={[3, 3, 0, 0]} />
              <Bar dataKey="rev" name="Real revenue" fill="#16a34a" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="ar-ledger-scroll ar-camp-daily">
          <table className="ar-table">
            <thead>
              <tr>
                <th className="left">Date</th><th>Cost</th><th>Conversions</th><th>Cost / conv.</th><th>Conv. value</th><th>Conv. value / cost</th>
                <th>Arrived</th><th>Value when complete</th><th>Value / cost when complete</th><th>Real revenue</th><th>Real ROAS</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((d) => (
                <tr key={d.label}>
                  <td className="left ar-mono">{ddmmyyyy(d.date)}</td>
                  <td className="ar-mono">{money(d.cost)}</td>
                  <td className="ar-mono">{d.conversions}</td>
                  <td className="ar-mono">{d.conversions ? money(d.cost / d.conversions) : dash}</td>
                  <td className="ar-mono">{d.convValue ? money(d.convValue) : dash}</td>
                  <td className="ar-mono">{d.cost ? fmtRatio(d.convValue / d.cost) : dash}</td>
                  <td className="ar-mono">{d.arrived ? money(d.arrived) : dash}</td>
                  <td className="ar-mono">{d.complete ? money(d.complete) : dash}</td>
                  <td className="ar-mono">{d.cost ? fmtRatio(d.complete / d.cost) : dash}</td>
                  <td className="ar-mono">{money(d.rev)}</td>
                  <td className="ar-mono">{d.cost ? fmtRatio(d.rev / d.cost) : dash}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </>
  );
}
