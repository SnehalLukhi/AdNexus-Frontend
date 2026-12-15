/* Custom date ranges for Apps / Sites: one id carries both dates, clamped to the data's history. */
import {
  customRangeId, parseCustomRange, normalizeRange, getRangeInfo, getAllApps,
  FIRST_DATA_DAY, LAST_DATA_DAY,
} from './appsData';
import { getAllSites } from './sitesData';

test('a custom range id round-trips and is ordered', () => {
  expect(customRangeId('2026-10-05', '2026-10-14')).toBe('custom:2026-10-05:2026-10-14');
  expect(parseCustomRange('custom:2026-10-14:2026-10-05')).toEqual({ start: '2026-10-05', end: '2026-10-14' });
  expect(parseCustomRange('7d')).toBeNull();
  expect(parseCustomRange('custom:bad')).toBeNull();
});

test('dates outside the history are clamped; junk falls back to the default', () => {
  expect(normalizeRange('custom:2020-01-01:2030-01-01')).toBe(`custom:${FIRST_DATA_DAY}:${LAST_DATA_DAY}`);
  expect(normalizeRange('custom:nope')).toBe('30d');
  expect(normalizeRange('7d')).toBe('7d');
});

test('a custom range covers exactly its days and compares with the period before it', () => {
  const info = getRangeInfo('custom:2026-10-05:2026-10-14');
  expect(info).toMatchObject({
    label: 'Custom', days: 10, startDate: '2026-10-05', endDate: '2026-10-14', compareLabel: 'vs previous period',
  });
  expect(info.prevSpanLabel).toBe('25 Sep – 4 Oct 2026');
});

test('presets still resolve as before', () => {
  expect(getRangeInfo('7d')).toMatchObject({ label: '7 days', days: 7, endDate: LAST_DATA_DAY });
});

test('Apps and Sites data follow a custom range', () => {
  const sum = (rows, k) => rows.reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const one = getAllApps('custom:2026-10-05:2026-10-05');
  const ten = getAllApps('custom:2026-10-05:2026-10-14');
  expect(one.length).toBe(ten.length);
  const key = Object.keys(ten[0]).find((k) => /revenue|earn/i.test(k) && typeof ten[0][k] === 'number');
  expect(sum(ten, key)).toBeGreaterThan(sum(one, key));

  const sites7 = getAllSites('7d');
  const sitesCustom7 = getAllSites('custom:2026-11-20:2026-11-26');
  expect(sum(sitesCustom7, 'revenueUsd')).toBeCloseTo(sum(sites7, 'revenueUsd'), 0);
});
