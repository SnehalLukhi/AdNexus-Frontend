import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Rows3, Rows4 } from 'lucide-react';
import { PageBar, ActionsMenu, FiltersMenu, FilterGroup } from '../components/ax/PageBar';
import TableSearchBar from '../components/ui/TableSearchBar';
import Button from '../components/ui/Button';
import {
  StatusBadge, fmtInr, fmtUsd, fmtPct, fmtRatio, fmtNum,
} from '../components/apps/AppsShared';
import AppsDateBar, { useAppsRange, appDetailPath } from '../components/apps/AppsDateBar';
import { useAuth } from '../store/useAuth';
import { filterAppsForUser } from '../utils/permissions';
import { getAllApps, getRangeInfo, APP_STATUSES } from '../mocks/appsData';
import './Apps.css';
import './AppReport.css';
import './AppDetailUx.css';
import './AppsPremium.css';

const GROUPS = [
  { id: 'app', label: 'App' },
  { id: 'partner', label: 'Partner' },
  { id: 'category', label: 'Category' },
  { id: 'status', label: 'Status' },
];

const COLUMNS = [
  { id: 'label', label: '', left: true },
  { id: 'status', label: 'Status', left: true, onlyApp: true },
  { id: 'count', label: 'Apps', num: true, notApp: true },
  { id: 'expense', label: 'Ad spend ₹', num: true },
  { id: 'gst', label: 'GST ₹', num: true },
  { id: 'revenueInr', label: 'Revenue ₹', num: true },
  { id: 'revenueUsd', label: 'Revenue $', num: true },
  { id: 'profit', label: 'Net profit ₹', num: true },
  { id: 'margin', label: 'Margin', num: true },
  { id: 'roas', label: 'ROAS', num: true },
];

const sum = (list, k) => list.reduce((s, r) => s + (Number(r[k]) || 0), 0);
const finish = (o) => ({
  ...o,
  gst: o.expense ? o.expense * 0.18 / 1.18 : 0,
  margin: o.revenueInr ? (o.profit / o.revenueInr) * 100 : 0,
  roas: o.expense ? o.revenueInr / o.expense : 0,
});

function toCsv(rows, groupLabel) {
  const head = [groupLabel, 'Apps', 'Ad spend INR', 'Revenue INR', 'Revenue USD', 'Net profit INR', 'Margin %', 'ROAS'];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [r.label, r.count, r.expense.toFixed(2), r.revenueInr.toFixed(2), r.revenueUsd.toFixed(2),
    r.profit.toFixed(2), r.margin.toFixed(1), r.roas.toFixed(2)].map(esc).join(','));
  return [head.map(esc).join(','), ...lines].join('\n');
}

export default function AppReportPage() {
  const navigate = useNavigate();
  const [range, setRange] = useAppsRange();
  const rangeInfo = getRangeInfo(range);
  const { user } = useAuth();
  const [density, setDensity] = useState('comfortable');
  const all = useMemo(() => filterAppsForUser(user, getAllApps(range)), [range, user]);

  const [group, setGroup] = useState('app');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState({ key: 'profit', dir: 'desc' });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((r) => {
      if (status !== 'all' && r.status !== status) return false;
      return !q || `${r.id} ${r.name} ${r.packageName} ${r.partner}`.toLowerCase().includes(q);
    });
  }, [all, search, status]);

  const rows = useMemo(() => {
    const map = new Map();
    filtered.forEach((r) => {
      const key = group === 'app' ? r.id : (r[group] || 'Unassigned');
      if (!map.has(key)) map.set(key, { key, label: group === 'app' ? r.name : key, items: [] });
      map.get(key).items.push(r);
    });
    const list = [...map.values()].map((g) => finish({
      key: g.key,
      label: g.label,
      sub: group === 'app' ? g.items[0].packageName : null,
      appNo: group === 'app' ? String(g.items[0].id).replace('APP-', '') : null,
      slug: group === 'app' ? g.items[0].slug : null,
      status: group === 'app' ? g.items[0].status : null,
      count: g.items.length,
      expense: sum(g.items, 'expense'),
      revenueInr: sum(g.items, 'revenueInr'),
      revenueUsd: sum(g.items, 'revenueUsd'),
      profit: sum(g.items, 'profit'),
    }));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir;
    });
  }, [filtered, group, sort]);

  const total = useMemo(() => finish({
    count: filtered.length,
    expense: sum(filtered, 'expense'),
    revenueInr: sum(filtered, 'revenueInr'),
    revenueUsd: sum(filtered, 'revenueUsd'),
    profit: sum(filtered, 'profit'),
  }), [filtered]);

  const groupLabel = GROUPS.find((g) => g.id === group).label;
  const cols = COLUMNS.filter((c) => (group === 'app' ? !c.notApp : !c.onlyApp));
  const theadRef = useRef(null);
  const tableRef = useRef(null);
  // the Total row sticks right under the sticky header, so measure the header's height (same as the Apps table)
  useLayoutEffect(() => {
    const h = theadRef.current?.offsetHeight;
    if (h && tableRef.current) tableRef.current.style.setProperty('--apps-head-h', `${h}px`);
  });
  const onSort = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  const download = () => {
    const blob = new Blob([toCsv(rows, groupLabel)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `app-report-${group}-${rangeInfo.startDate}_${rangeInfo.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="apps-page ax-page">
      <PageBar title="App report" meta={rangeInfo.spanLabel}>
        <AppsDateBar value={range} onChange={setRange} />
        <FiltersMenu count={status !== 'all' ? 1 : 0} onClear={status !== 'all' ? () => setStatus('all') : undefined}>
          <FilterGroup title="Status">
            <select className="ax-select is-block" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">Any</option>
              {APP_STATUSES.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </FilterGroup>
        </FiltersMenu>
        <Button variant="ghost" onClick={download}><Download size={14} aria-hidden /> CSV</Button>
        <ActionsMenu
          items={[
            density === 'comfortable'
              ? { label: 'Compact rows', icon: Rows4, onSelect: () => setDensity('compact') }
              : { label: 'Comfortable rows', icon: Rows3, onSelect: () => setDensity('comfortable') },
          ]}
        />
      </PageBar>

      <section className="pg-group" aria-label="Report table">
        <div className="ax-tablebar">
          <div className="apps-segment" role="group" aria-label="Group by">
            {GROUPS.map((g) => (
              <button key={g.id} type="button" className={group === g.id ? 'is-active' : ''} onClick={() => setGroup(g.id)}>By {g.label.toLowerCase()}</button>
            ))}
          </div>
          <TableSearchBar value={search} onChange={setSearch} placeholder="Search apps or partners" />
          <span className="ax-tablebar-count">{rows.length} {rows.length === 1 ? 'row' : 'rows'}</span>
        </div>
        <div className="table-wrap apps-table-wrap">
          <table className={`data-table apps-table apps-table--${density}`} ref={tableRef}>
            <thead ref={theadRef}>
              <tr>
                {cols.map((c) => (
                  <th
                    key={c.id}
                    className={`is-sortable${c.num ? ' num' : ''}${c.left ? ' left' : ''}`}
                    onClick={() => onSort(c.id)}
                    aria-sort={sort.key === c.id ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    {c.id === 'label' ? groupLabel : c.label}
                    {sort.key === c.id ? <span className="sort-ind">{sort.dir === 'asc' ? '▲' : '▼'}</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="apps-total-row">
                <td className="left" data-label={groupLabel}><strong>Total</strong> <span className="apps-sub apps-sub--inline">{fmtNum(total.count)} {total.count === 1 ? 'app' : 'apps'}</span></td>
                {group === 'app' ? <td className="left apps-total-blank" /> : <td className="num" data-label="Apps">{fmtNum(total.count)}</td>}
                <td className="num" data-label="Ad spend ₹">{fmtInr(total.expense)}</td>
                <td className="num" data-label="GST ₹">{fmtInr(total.gst)}</td>
                <td className="num" data-label="Revenue ₹">{fmtInr(total.revenueInr)}</td>
                <td className="num" data-label="Revenue $">{fmtUsd(total.revenueUsd)}</td>
                <td className={`num ${total.profit < 0 ? 'apps-neg' : 'apps-pos'}`} data-label="Net profit ₹">{fmtInr(total.profit)}</td>
                <td className={`num ${total.margin < 0 ? 'apps-neg' : ''}`} data-label="Margin">{fmtPct(total.margin)}</td>
                <td className="num" data-label="ROAS">{fmtRatio(total.roas)}</td>
              </tr>
              {rows.length === 0 ? (
                <tr><td colSpan={cols.length} className="apps-empty"><p className="apps-empty-title">No data for these filters</p></td></tr>
              ) : rows.map((r) => (
                <tr
                  key={r.key}
                  className={r.slug ? 'apps-row' : undefined}
                  role={r.slug ? 'link' : undefined}
                  tabIndex={r.slug ? 0 : undefined}
                  onClick={r.slug ? () => navigate(appDetailPath(r.slug, range)) : undefined}
                  onKeyDown={r.slug ? (e) => { if (e.key === 'Enter') navigate(appDetailPath(r.slug, range)); } : undefined}
                >
                  <td className="left apps-cell-app">
                    <span className="apps-name">{r.appNo ? <span className="apps-idnum" title={`App ID ${r.key}`}>{r.appNo}</span> : null}{r.label}</span>
                    {r.sub ? (
                      <a
                        className="apps-sub apps-pkg apps-store-link"
                        href={`https://play.google.com/store/apps/details?id=${encodeURIComponent(r.sub)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open on Google Play"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >{r.sub} ↗</a>
                    ) : null}
                  </td>
                  {group === 'app'
                    ? <td className="left" data-label="Status"><StatusBadge status={r.status} /></td>
                    : <td className="num" data-label="Apps">{fmtNum(r.count)}</td>}
                  <td className="num" data-label="Ad spend ₹">{fmtInr(r.expense)}</td>
                  <td className="num" data-label="GST ₹">{fmtInr(r.gst)}</td>
                  <td className="num" data-label="Revenue ₹">{fmtInr(r.revenueInr)}</td>
                  <td className="num" data-label="Revenue $">{fmtUsd(r.revenueUsd)}</td>
                  <td className={`num ${r.profit < 0 ? 'apps-neg' : 'apps-pos'}`} data-label="Net profit ₹">{fmtInr(r.profit)}</td>
                  <td className={`num ${r.margin < 0 ? 'apps-neg' : ''}`} data-label="Margin">{fmtPct(r.margin)}</td>
                  <td className="num" data-label="ROAS">{fmtRatio(r.roas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
