import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MultiSelect from './MultiSelect';
import CompareMenu from '../ax/CompareMenu';
import DateRangeBar from '../ax/DateRangeBar';
import { FiltersMenu, FilterGroup } from '../ax/PageBar';
import SavedFiltersBar from './SavedFiltersBar';
import { DATE_PRESETS } from '../../utils/gamReportCatalog';
import { presetRange } from '../../utils/datetime';
import { previousPeriodRange } from '../../utils/periodCompare';
import { loadComparePrefs, saveComparePrefs } from '../../utils/dashCharts';
import { isCustomRangeIncomplete } from '../../utils/dateRestriction';
import { isAllSelection } from '../../utils/inventorySelection';
import {
  getRecentFilters,
  saveRecentFilter,
  applyRecentFilter,
  removeRecentFilter,
} from '../../utils/recentFilters';
import { useMedia } from '../../hooks/useMedia';
import { useReportHotkeys } from '../../hooks/useReportHotkeys';
import { publisherDimKeys, ADMOB_EXTRA_DIM_KEYS } from '../../hooks/usePublisherReport';

const ADMOB_CORE_FIELDS = [
  { key: 'apps', label: 'Apps', icon: 'apps', placeholder: 'Select apps' },
  { key: 'formats', label: 'Formats', icon: 'adunit', placeholder: 'Select formats' },
  { key: 'countries', label: 'Countries', icon: 'domain', placeholder: 'Select countries' },
  { key: 'platforms', label: 'Platforms', icon: 'sites', placeholder: 'Select platforms' },
];

const ADMOB_EXTRA_FIELDS = [
  { key: 'adUnits', label: 'Ad units', icon: 'adunit', placeholder: 'Select ad units' },
  { key: 'adSources', label: 'Ad sources', icon: 'apps', placeholder: 'Select ad sources' },
  { key: 'adSourceInstances', label: 'Ad source instances', icon: 'adunit', placeholder: 'Select instances' },
  { key: 'mediationGroups', label: 'Mediation groups', icon: 'domain', placeholder: 'Select mediation groups' },
];

const ADSENSE_FIELDS = [
  { key: 'sites', label: 'Sites', icon: 'sites', placeholder: 'Select sites' },
  { key: 'countries', label: 'Countries', icon: 'domain', placeholder: 'Select countries' },
  { key: 'platforms', label: 'Platforms', icon: 'apps', placeholder: 'Select platforms' },
];

function fieldsWithValues(extraFields, applied) {
  return extraFields
    .filter((f) => {
      const vals = applied?.[f.key];
      return Array.isArray(vals) && vals.length && !isAllSelection(vals);
    })
    .map((f) => f.key);
}

function cloneFilters(src = {}) {
  const out = {};
  for (const [k, v] of Object.entries(src)) {
    out[k] = Array.isArray(v) ? [...v] : v;
  }
  return out;
}

function buildChips(fields, applied, options, range) {
  const chips = [];
  if (range?.startDate && range?.endDate) {
    chips.push({
      id: 'date-range',
      field: 'date',
      value: null,
      category: 'Date',
      label: `${range.startDate} → ${range.endDate}`,
      removable: false,
    });
  }
  for (const f of fields) {
    const vals = applied[f.key];
    if (!vals?.length || isAllSelection(vals)) continue;
    const optList = options[f.key] || [];
    const labelFor = (id) => optList.find((o) => o.value === id)?.label || id;
    vals.forEach((id) => {
      chips.push({
        id: `${f.key}:${id}`,
        field: f.key,
        value: id,
        category: f.label,
        label: labelFor(id),
        removable: true,
      });
    });
  }
  return chips;
}

function scopedRecent(list, product) {
  return (list || []).filter((item) => (item?.snapshot?.scope || item?.snapshot?.product) === product);
}

/**
 * GAM Dashboard filter card: compare bar, date toolbar, presets, chips, inventory grid.
 */
export default function ProductReportFilters({
  product = 'admob',
  range,
  onRangeChange,
  filters = {},
  filterOptions = {},
  onFilterChange,
  onFiltersApply,
  onClear,
  canUseFilters = true,
  disabled = false,
  datePreset = 'last7',
  onDatePresetChange,
  compareMode = 'prior',
  onCompareModeChange,
  compareStart = '',
  compareEnd = '',
  onCompareStart,
  onCompareEnd,
  showCompare = true,
  onApply,
  userId,
  savedPage,
  getSavedFilterSnapshot,
  getSharePayload,
  onApplySavedFilter,
  onApplyRecentFilter,
  timeZone = null,
  /** AdMob Reporting: allow adding ad unit / ad source / mediation filters. */
  enableExtraFilters = false,
  /** Domain users: only these filter keys are shown (null = no restriction). */
  allowedFilterKeys = null,
}) {
  const allowKey = useCallback(
    (f) => !allowedFilterKeys || allowedFilterKeys.includes(f.key),
    [allowedFilterKeys]
  );
  const coreFields = useMemo(
    () => (product === 'adsense' ? ADSENSE_FIELDS : ADMOB_CORE_FIELDS).filter(allowKey),
    [product, allowKey]
  );
  const extraFields = useMemo(
    () => (product === 'admob' && enableExtraFilters ? ADMOB_EXTRA_FIELDS : []).filter(allowKey),
    [product, enableExtraFilters, allowKey]
  );
  const dimKeyList = useMemo(
    () => publisherDimKeys(product, { includeExtra: enableExtraFilters }),
    [product, enableExtraFilters]
  );
  const isNarrow = useMedia('(max-width: 768px)');
  const [, setMobileFiltersOpen] = useState(() => !isNarrow);
  const [, setBreakdownOpen] = useState(true);
  const [draftStart, setDraftStart] = useState(range?.startDate || '');
  const [draftEnd, setDraftEnd] = useState(range?.endDate || '');
  const [draftFilters, setDraftFilters] = useState(() => cloneFilters(filters));
  const [recentFilters, setRecentFilters] = useState(() => scopedRecent(getRecentFilters(userId), product));
  const [activeExtraKeys, setActiveExtraKeys] = useState(() => fieldsWithValues(extraFields, filters));
  const [extraMenuOpen, setExtraMenuOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [recentOpen, setRecentOpen] = useState(false);
  const recentMenuRef = useRef(null);
  const datePickerRef = useRef(null);
  const extraMenuRef = useRef(null);

  const visibleFields = useMemo(() => {
    if (!extraFields.length) return coreFields;
    const extras = extraFields.filter((f) => activeExtraKeys.includes(f.key));
    return [...coreFields, ...extras];
  }, [coreFields, extraFields, activeExtraKeys]);

  const availableExtraFields = useMemo(
    () => extraFields.filter((f) => !activeExtraKeys.includes(f.key)),
    [extraFields, activeExtraKeys]
  );

  useEffect(() => {
    setMobileFiltersOpen(!isNarrow);
  }, [isNarrow]);

  useEffect(() => {
    if (datePreset !== 'custom') {
      setDraftStart(range?.startDate || '');
      setDraftEnd(range?.endDate || '');
    }
  }, [range?.startDate, range?.endDate, datePreset]);

  useEffect(() => {
    setDraftFilters(cloneFilters(filters));
    if (extraFields.length) {
      setActiveExtraKeys((prev) => {
        const fromVals = fieldsWithValues(extraFields, filters);
        const merged = new Set([...prev, ...fromVals]);
        return extraFields.map((f) => f.key).filter((k) => merged.has(k));
      });
    }
  }, [filters, extraFields]);

  useEffect(() => {
    setRecentFilters(scopedRecent(getRecentFilters(userId), product));
  }, [userId, product]);

  useEffect(() => {
    if (!recentOpen) return undefined;
    const onDoc = (e) => {
      if (recentMenuRef.current && !recentMenuRef.current.contains(e.target)) setRecentOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [recentOpen]);

  useEffect(() => {
    if (!datePickerOpen) return undefined;
    const onDoc = (e) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target)) setDatePickerOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [datePickerOpen]);

  useEffect(() => {
    if (!extraMenuOpen) return undefined;
    const onDoc = (e) => {
      if (extraMenuRef.current && !extraMenuRef.current.contains(e.target)) {
        setExtraMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [extraMenuOpen]);

  const customIncomplete = isCustomRangeIncomplete(datePreset, draftStart, draftEnd);

  const appliedChips = useMemo(
    () => buildChips(visibleFields, filters, filterOptions, range),
    [visibleFields, filters, filterOptions, range]
  );

  const commitDimensionFilters = useCallback((next) => {
    const scoped = {};
    for (const key of dimKeyList) {
      scoped[key] = next?.[key] || [];
    }
    // Drop extra keys that were removed from the UI
    if (enableExtraFilters) {
      for (const key of ADMOB_EXTRA_DIM_KEYS) {
        if (!activeExtraKeys.includes(key)) scoped[key] = [];
      }
    }
    if (typeof onFiltersApply === 'function') {
      onFiltersApply(scoped);
      return;
    }
    dimKeyList.forEach((key) => onFilterChange?.(key, scoped[key] || []));
  }, [onFiltersApply, onFilterChange, dimKeyList, enableExtraFilters, activeExtraKeys]);

  const persistRecent = useCallback((nextRange, nextFilters, nextPreset) => {
    const snapshot = {
      scope: product,
      product,
      preset: nextPreset,
      startDate: nextRange?.startDate,
      endDate: nextRange?.endDate,
    };
    for (const key of dimKeyList) {
      snapshot[key] = nextFilters?.[key] || [];
    }
    setRecentFilters(scopedRecent(saveRecentFilter(snapshot, userId), product));
  }, [product, userId, dimKeyList]);

  const applyPreset = useCallback((id) => {
    onDatePresetChange?.(id);
    if (id === 'custom') {
      setDraftStart('');
      setDraftEnd('');
      setMobileFiltersOpen(true);
      setBreakdownOpen(true);
      return;
    }
    const next = presetRange(id, timeZone ? { timeZone } : {});
    setDraftStart(next.startDate);
    setDraftEnd(next.endDate);
    onRangeChange?.(next);
  }, [onDatePresetChange, onRangeChange, timeZone]);

  const applyFilter = useCallback(() => {
    if (datePreset === 'custom') {
      if (customIncomplete) return;
      onRangeChange?.({ startDate: draftStart, endDate: draftEnd });
    }
    commitDimensionFilters(draftFilters);
    const nextRange = datePreset === 'custom'
      ? { startDate: draftStart, endDate: draftEnd }
      : range;
    persistRecent(nextRange, draftFilters, datePreset);
    onApply?.();
  }, [
    datePreset, customIncomplete, draftStart, draftEnd, onRangeChange,
    commitDimensionFilters, draftFilters, onApply, persistRecent, range,
  ]);

  const resetAll = useCallback(() => {
    const next = presetRange('last7', timeZone ? { timeZone } : {});
    onDatePresetChange?.('last7');
    setDraftStart(next.startDate);
    setDraftEnd(next.endDate);
    setDraftFilters({});
    setActiveExtraKeys([]);
    setExtraMenuOpen(false);
    onRangeChange?.(next);
    onClear?.();
  }, [onDatePresetChange, onRangeChange, onClear, timeZone]);

  const addExtraField = useCallback((key) => {
    setActiveExtraKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
    setExtraMenuOpen(false);
    setBreakdownOpen(true);
    setMobileFiltersOpen(true);
  }, []);

  const removeExtraField = useCallback((key) => {
    setActiveExtraKeys((prev) => prev.filter((k) => k !== key));
    setDraftFilters((prev) => ({ ...prev, [key]: [] }));
  }, []);

  const handleCompareMode = useCallback((mode) => {
    onCompareModeChange?.(mode);
    if (mode === 'custom' && (!compareStart || !compareEnd)) {
      const prior = previousPeriodRange(range?.startDate, range?.endDate);
      if (prior) {
        onCompareStart?.(prior.startDate);
        onCompareEnd?.(prior.endDate);
      }
    }
  }, [onCompareModeChange, compareStart, compareEnd, range, onCompareStart, onCompareEnd]);

  const handleApplySaved = useCallback((snapshot) => {
    const next = {};
    for (const key of dimKeyList) {
      next[key] = Array.isArray(snapshot?.[key]) ? snapshot[key] : [];
    }
    setDraftFilters(next);
    if (extraFields.length) {
      setActiveExtraKeys(fieldsWithValues(extraFields, next));
    }
    onApplySavedFilter?.(snapshot);
    if (!onApplySavedFilter) commitDimensionFilters(next);
  }, [dimKeyList, extraFields, onApplySavedFilter, commitDimensionFilters]);

  const handleApplyRecent = useCallback((item) => {
    const snapshot = applyRecentFilter(item.snapshot);
    const next = {};
    for (const key of dimKeyList) {
      next[key] = Array.isArray(snapshot[key]) ? snapshot[key] : [];
    }
    setDraftFilters(next);
    if (extraFields.length) {
      setActiveExtraKeys(fieldsWithValues(extraFields, next));
    }
    if (snapshot.startDate && snapshot.endDate) {
      setDraftStart(snapshot.startDate);
      setDraftEnd(snapshot.endDate);
    }
    onApplyRecentFilter?.(snapshot);
    if (!onApplyRecentFilter) {
      if (snapshot.preset) onDatePresetChange?.(snapshot.preset);
      if (snapshot.startDate && snapshot.endDate) {
        onRangeChange?.({ startDate: snapshot.startDate, endDate: snapshot.endDate });
      }
      commitDimensionFilters(next);
    }
  }, [dimKeyList, extraFields, onApplyRecentFilter, onDatePresetChange, onRangeChange, commitDimensionFilters]);

  useReportHotkeys({
    enabled: canUseFilters && !disabled,
    onApply: () => {
      if (customIncomplete) return;
      applyFilter();
    },
    onReset: resetAll,
  });

  const applyDisabled = disabled || !canUseFilters || customIncomplete;
  const savedSnapshot = getSavedFilterSnapshot
    || (() => {
      const snap = {};
      for (const key of dimKeyList) snap[key] = draftFilters[key] || [];
      return snap;
    });

  const activeFilterCount = appliedChips.filter((c) => c.removable).length;

  // Custom range from the calendar applies straight away (same as a preset), and is remembered in Recent.
  const applyCustomRange = (sd, ed) => {
    onDatePresetChange?.('custom');
    setDraftStart(sd);
    setDraftEnd(ed);
    const next = { startDate: sd, endDate: ed };
    onRangeChange?.(next);
    persistRecent(next, filters, 'custom');
  };
  const showExtra = (key) => activeExtraKeys.includes(key);

  return (
    <div className="ax-toolbar product-filter-shell">
      <DateRangeBar
        presets={DATE_PRESETS}
        value={datePreset}
        startDate={range?.startDate}
        endDate={range?.endDate}
        onSelect={applyPreset}
        onCustomApply={applyCustomRange}
        disabled={disabled || !canUseFilters}
      />
      {showCompare && (
        <CompareMenu
          mode={compareMode}
          onModeChange={handleCompareMode}
          customStart={compareStart}
          customEnd={compareEnd}
          onCustomStart={onCompareStart}
          onCustomEnd={onCompareEnd}
          disabled={disabled}
        />
      )}
      {canUseFilters && (
        <FiltersMenu count={activeFilterCount} onApply={applyFilter} onClear={resetAll} applyDisabled={applyDisabled}>
          {savedPage ? (
            <FilterGroup title="Saved filters">
              <SavedFiltersBar
                page={savedPage}
                userId={userId}
                getSnapshot={savedSnapshot}
                onApply={handleApplySaved}
                canSave={canUseFilters}
                disabled={disabled}
              />
            </FilterGroup>
          ) : null}
          {recentFilters.length > 0 && (
            <FilterGroup title="Recent">
              <div className="ax-chip-row">
                {recentFilters.slice(0, 5).map((item) => (
                  <span key={item.id} className="ax-chip is-action">
                    <button type="button" className="ax-chip-main" onClick={() => handleApplyRecent(item)} title={item.label}>
                      {item.label}
                    </button>
                    <button
                      type="button"
                      className="ax-chip-x"
                      aria-label={`Remove ${item.label} from recent`}
                      onClick={() => setRecentFilters(scopedRecent(removeRecentFilter(item.id, userId), product))}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </FilterGroup>
          )}
          {[...coreFields, ...extraFields].map((f) => (
            extraFields.includes(f) && !showExtra(f.key) ? null : (
              <FilterGroup key={f.key} title={f.label}>
                <MultiSelect
                  options={filterOptions[f.key] || []}
                  value={draftFilters[f.key] || []}
                  onChange={(v) => setDraftFilters((prev) => ({ ...prev, [f.key]: v }))}
                  placeholder={`All ${f.label.toLowerCase()}`}
                  disabled={disabled}
                  searchable
                />
                {extraFields.includes(f) && (
                  <button type="button" className="ax-link-btn" onClick={() => removeExtraField(f.key)}>Remove</button>
                )}
              </FilterGroup>
            )
          ))}
          {availableExtraFields.length > 0 && (
            <FilterGroup title="More filters">
              <div className="ax-chip-row">
                {availableExtraFields.map((f) => (
                  <button key={f.key} type="button" className="ax-chip is-add" onClick={() => addExtraField(f.key)}>+ {f.label}</button>
                ))}
              </div>
            </FilterGroup>
          )}
        </FiltersMenu>
      )}
    </div>
  );
}

/** Persisted compare-mode state (mirrors GAM Dashboard prefs). */
export function useProductCompareState(userId) {
  const [compareMode, setCompareMode] = useState(() => loadComparePrefs(userId).mode || 'prior');
  const [compareStart, setCompareStart] = useState(() => loadComparePrefs(userId).startDate || '');
  const [compareEnd, setCompareEnd] = useState(() => loadComparePrefs(userId).endDate || '');

  useEffect(() => {
    const prefs = loadComparePrefs(userId);
    setCompareMode(prefs.mode || 'prior');
    setCompareStart(prefs.startDate || '');
    setCompareEnd(prefs.endDate || '');
  }, [userId]);

  useEffect(() => {
    saveComparePrefs(userId, { mode: compareMode, startDate: compareStart, endDate: compareEnd });
  }, [userId, compareMode, compareStart, compareEnd]);

  return {
    compareMode,
    setCompareMode,
    compareStart,
    setCompareStart,
    compareEnd,
    setCompareEnd,
  };
}
