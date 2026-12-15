import React, { useEffect, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { CalendarDays, ChevronDown, Check } from 'lucide-react';
import RangeCalendar, { formatShort } from './RangeCalendar';

/** Short labels for the presets shown directly in the bar; anything else lives under "More". */
const PINNED = {
  today: 'Today',
  yesterday: 'Yesterday',
  last7: '7D',
  '7d': '7D',
  last30: '30D',
  '30d': '30D',
  thisMonth: 'This month',
};

export const sentenceCase = (s) => {
  const t = String(s || '').trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
};

function useNarrow(query = '(max-width: 640px)') {
  const [on, setOn] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const fn = () => setOn(mq.matches);
    fn();
    mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', fn) : mq.removeListener(fn));
  }, [query]);
  return on;
}

/**
 * One compact date control: pinned presets as a segmented bar, the page's other presets under "More",
 * and "Custom" opening a range calendar with Apply. Presets apply as soon as they are picked.
 * Presentation only — the page keeps its own preset ids, range maths and loading.
 */
export default function DateRangeBar({
  presets = [],
  value,
  startDate,
  endDate,
  onSelect,
  onCustomApply,
  minDate,
  maxDate,
  disabled = false,
  ariaLabel = 'Date range',
}) {
  const narrow = useNarrow();
  const [moreOpen, setMoreOpen] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [draft, setDraft] = useState({ start: startDate || '', end: endDate || '' });

  const list = presets.filter((p) => p.id !== 'custom');
  const hasCustom = presets.some((p) => p.id === 'custom') && typeof onCustomApply === 'function';
  const order = Object.keys(PINNED);
  const pinned = list.filter((p) => PINNED[p.id]).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const more = list.filter((p) => !PINNED[p.id]);
  const labelOf = (p) => sentenceCase(p.label);
  const activePreset = list.find((p) => p.id === value);
  const moreActive = more.some((p) => p.id === value);
  const isCustom = value === 'custom';
  const rangeText = startDate && endDate
    ? (startDate === endDate ? formatShort(startDate) : `${formatShort(startDate)} – ${formatShort(endDate)}`)
    : '';

  const openCustom = (open) => {
    if (open) setDraft({ start: startDate || '', end: endDate || '' });
    setCustomOpen(open);
  };
  const applyCustom = () => {
    if (!draft.start) return;
    onCustomApply(draft.start, draft.end || draft.start);
    setCustomOpen(false);
  };
  const choose = (id) => {
    setMoreOpen(false);
    if (id !== value || id === 'custom') onSelect(id);
  };

  const customPanel = (
    <Popover.Portal>
      <Popover.Content className="ax-pop ax-date-pop" align="end" sideOffset={6} collisionPadding={12}>
        <RangeCalendar
          start={draft.start}
          end={draft.end}
          min={minDate}
          max={maxDate}
          months={narrow ? 1 : 2}
          onChange={(s, e) => setDraft({ start: s, end: e })}
        />
        <div className="ax-date-foot">
          <span className="ax-date-sel">
            {!draft.start ? 'Start date – End date'
              : !draft.end ? `${formatShort(draft.start)} – End date`
                : draft.end === draft.start ? formatShort(draft.start)
                  : `${formatShort(draft.start)} – ${formatShort(draft.end)}`}
          </span>
          <button type="button" className="ax-btn" onClick={() => setCustomOpen(false)}>Cancel</button>
          <button type="button" className="ax-btn is-primary" onClick={applyCustom} disabled={!draft.start}>Apply</button>
        </div>
      </Popover.Content>
    </Popover.Portal>
  );

  if (narrow) {
    // Phones: one button with the current range; presets in a list, Custom opens the calendar.
    return (
      <div className="ax-datebar is-compact" aria-label={ariaLabel}>
        <Popover.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Popover.Trigger asChild>
            <button type="button" className="ax-btn ax-date-trigger" disabled={disabled}>
              <CalendarDays size={15} aria-hidden />
              <span>{isCustom ? (rangeText || 'Custom') : (activePreset ? labelOf(activePreset) : 'Dates')}</span>
              <ChevronDown size={14} aria-hidden />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className="ax-pop" align="start" sideOffset={6} collisionPadding={12}>
              {list.map((p) => (
                <button type="button" key={p.id} className={`ax-pop-item${p.id === value ? ' is-on' : ''}`} onClick={() => choose(p.id)}>
                  <span className="ax-pop-item-text">{labelOf(p)}</span>
                  {p.id === value && <Check size={14} aria-hidden />}
                </button>
              ))}
              {hasCustom && (
                <button type="button" className={`ax-pop-item${isCustom ? ' is-on' : ''}`} onClick={() => { setMoreOpen(false); openCustom(true); }}>
                  <span className="ax-pop-item-text">Custom range…</span>
                </button>
              )}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {hasCustom && (
          <Popover.Root open={customOpen} onOpenChange={openCustom}>
            <Popover.Anchor className="ax-date-anchor" />
            {customPanel}
          </Popover.Root>
        )}
      </div>
    );
  }

  return (
    <div className="ax-datebar" role="group" aria-label={ariaLabel}>
      {pinned.map((p) => (
        <button
          type="button"
          key={p.id}
          className={`ax-seg${p.id === value ? ' is-on' : ''}`}
          aria-pressed={p.id === value}
          title={labelOf(p)}
          disabled={disabled}
          onClick={() => choose(p.id)}
        >
          {PINNED[p.id]}
        </button>
      ))}
      {more.length > 0 && (
        <Popover.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Popover.Trigger asChild>
            <button type="button" className={`ax-seg${moreActive ? ' is-on' : ''}`} disabled={disabled}>
              {moreActive ? labelOf(activePreset) : 'More'}
              <ChevronDown size={13} aria-hidden />
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className="ax-pop" align="start" sideOffset={6} collisionPadding={12}>
              {more.map((p) => (
                <button type="button" key={p.id} className={`ax-pop-item${p.id === value ? ' is-on' : ''}`} onClick={() => choose(p.id)}>
                  <span className="ax-pop-item-text">{labelOf(p)}</span>
                  {p.id === value && <Check size={14} aria-hidden />}
                </button>
              ))}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      {hasCustom && (
        <>
          <span className="ax-seg-div" aria-hidden />
          <Popover.Root open={customOpen} onOpenChange={openCustom}>
            <Popover.Trigger asChild>
              <button type="button" className={`ax-seg${isCustom ? ' is-on' : ''}`} disabled={disabled}>
                <CalendarDays size={14} aria-hidden />
                {isCustom && rangeText ? rangeText : 'Custom'}
              </button>
            </Popover.Trigger>
            {customPanel}
          </Popover.Root>
        </>
      )}
    </div>
  );
}
