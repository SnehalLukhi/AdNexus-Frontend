import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import DateRangeBar from './DateRangeBar';
import { DASHBOARD_DATE_PRESETS } from '../../utils/gamReportCatalog';

global.IS_REACT_ACT_ENVIRONMENT = true;
let root; let container;
beforeEach(() => {
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }));
  container = document.createElement('div');
  document.body.appendChild(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });

const mount = async (props) => {
  root = createRoot(container);
  await act(async () => {
    root.render(<DateRangeBar presets={DASHBOARD_DATE_PRESETS} value="last7" onSelect={() => {}} onCustomApply={() => {}} {...props} />);
  });
};
const buttons = () => [...container.querySelectorAll('button')];

test('shows the pinned presets in order, then More and Custom', async () => {
  await mount();
  expect(buttons().map((b) => b.textContent.trim())).toEqual(['Today', 'Yesterday', '7D', '30D', 'This month', 'More', 'Custom']);
  const on = buttons().find((b) => b.getAttribute('aria-pressed') === 'true');
  expect(on.textContent).toBe('7D');
});

test('a preset applies immediately', async () => {
  const onSelect = jest.fn();
  await mount({ onSelect });
  await act(async () => { buttons().find((b) => b.textContent === 'Yesterday').click(); });
  expect(onSelect).toHaveBeenCalledWith('yesterday');
});

test('a preset under More shows its name in the bar when active', async () => {
  await mount({ value: 'lastYear' });
  expect(container.textContent).toContain('Last year');
  expect(container.textContent).not.toContain('More');
});

test('custom range shows its dates in the bar', async () => {
  await mount({ value: 'custom', startDate: '2026-12-01', endDate: '2026-12-10' });
  expect(container.textContent).toContain('1 Dec – 10 Dec');
});
