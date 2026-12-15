import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import RoiCountryTreeTable from './RoiCountryTreeTable';

global.IS_REACT_ACT_ENVIRONMENT = true;

const metrics = {
  adsSpend: 100, impressions: 1000, clicks: 20, earn: 150, profitSpend: 50, roiSpendPercent: 50,
};
const TREE = [{
  id: 'c:US',
  label: 'United States (US)',
  countryCode: 'US',
  dateLabel: '2026-11-01 → 2026-11-30',
  appEarn: 120,
  siteEarn: 30,
  ...metrics,
  accounts: [
    { id: 'a:1', label: 'Account one', customerId: '111', ...metrics, packages: [] },
    { id: 'a:2', label: 'Account two', customerId: '222', ...metrics, packages: [] },
  ],
}];

let root;
let container;
beforeEach(() => {
  window.matchMedia = window.matchMedia || ((q) => ({
    matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  }));
  container = document.createElement('div');
  document.body.appendChild(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const mount = async () => {
  root = createRoot(container);
  await act(async () => { root.render(<RoiCountryTreeTable tree={TREE} canDownload={false} />); });
};

test('country cell: chevron, then line 1 (flag, name, count) and line 2 (App · Site)', async () => {
  await mount();
  const toggle = container.querySelector('tr.roi-tree-row--country .roi-tree-toggle');
  const [chevron, body] = toggle.children;
  expect(chevron.classList.contains('roi-tree-chevron')).toBe(true);
  expect(body.classList.contains('roi-tree-body')).toBe(true);

  const [line1, line2] = body.children;
  expect(line1.classList.contains('roi-tree-line')).toBe(true);
  expect(line1.querySelector('.roi-tree-label-text').textContent).toBe('United States (US)');
  expect(line1.querySelector('.roi-tree-badge').textContent).toBe('2 accounts');
  expect(line1.lastElementChild.classList.contains('roi-tree-badge')).toBe(true);

  expect(line2.classList.contains('roi-tree-earn-split')).toBe(true);
  expect(line2.textContent).toMatch(/^App .*·.*Site /);
});

test('expand / collapse still works and child rows use the same structure', async () => {
  await mount();
  const toggle = container.querySelector('tr.roi-tree-row--country .roi-tree-toggle');
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(container.querySelectorAll('tr.roi-tree-row--account')).toHaveLength(0);

  await act(async () => { toggle.click(); });
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  const accounts = container.querySelectorAll('tr.roi-tree-row--account');
  expect(accounts).toHaveLength(2);
  accounts.forEach((row) => {
    expect(row.querySelector('.roi-tree-toggle > .roi-tree-body > .roi-tree-line .roi-tree-label-text')).not.toBeNull();
  });

  await act(async () => { toggle.click(); });
  expect(container.querySelectorAll('tr.roi-tree-row--account')).toHaveLength(0);
});

test('total row label is marked for alignment with the names', async () => {
  await mount();
  expect(container.querySelector('tfoot td.roi-tree-total .roi-tree-line .roi-tree-label-text').textContent).toBe('Total');
});
