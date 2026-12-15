import React, { useCallback } from 'react';
import DateRangeBar from '../ax/DateRangeBar';
import { useSearchParams } from 'react-router-dom';
import {
  RANGES, DEFAULT_RANGE, normalizeRange, getRangeInfo,
  parseCustomRange, customRangeId, FIRST_DATA_DAY, LAST_DATA_DAY,
} from '../../mocks/appsData';

/**
 * The selected date range lives in the URL (?range=7d, or ?range=custom:2026-11-01:2026-11-14)
 * so it survives refresh and navigation.
 */
export function useAppsRange() {
  const [params, setParams] = useSearchParams();
  const range = normalizeRange(params.get('range') || DEFAULT_RANGE);
  const setRange = useCallback((next) => {
    setParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('range', next);
      return p;
    }, { replace: true });
  }, [setParams]);
  return [range, setRange];
}

export const appsListPath = (range) => `/apps?range=${encodeURIComponent(range)}`;
export const appDetailPath = (slug, range, tab) => (
  `/apps/${slug}?range=${encodeURIComponent(range)}${tab && tab !== 'report' ? `&tab=${tab}` : ''}`);

const PRESETS = [...RANGES, { id: 'custom', label: 'Custom' }];

/**
 * Shared date control for Apps, Sites and an app's detail page: Today · Yesterday · 7D · 30D ·
 * This month · More ▾ · Custom (two-month calendar with Cancel / Apply).
 * `value` is the range id; `onChange` gets a preset id or a custom range id.
 */
export default function AppsDateBar({ value, onChange }) {
  const custom = parseCustomRange(value);
  const info = getRangeInfo(value);
  return (
    <DateRangeBar
      presets={PRESETS}
      value={custom ? 'custom' : value}
      startDate={info.startDate}
      endDate={info.endDate}
      onSelect={(id) => { if (id !== 'custom') onChange(id); }}
      onCustomApply={(start, end) => onChange(customRangeId(start, end))}
      minDate={FIRST_DATA_DAY}
      maxDate={LAST_DATA_DAY}
    />
  );
}
