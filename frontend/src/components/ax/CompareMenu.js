import React, { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Check, ChevronDown } from 'lucide-react';
import RangeCalendar from './RangeCalendar';
import { COMPARE_MODES } from '../../utils/report/periodCompare';

/**
 * Compact "vs …" control for period comparison. Same props as the old CompareRangeBar, so pages keep
 * their compare state and maths; the custom range is picked on a calendar and applied with Apply.
 */
export default function CompareMenu({
  mode = 'prior',
  onModeChange,
  customStart = '',
  customEnd = '',
  onCustomStart,
  onCustomEnd,
  minDate,
  maxDate,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState({ start: customStart, end: customEnd });
  const current = COMPARE_MODES.find((m) => m.id === mode) || COMPARE_MODES[0];
  const label = mode === 'custom' ? 'Custom range' : current.label;

  const onOpen = (v) => {
    setOpen(v);
    if (v) {
      setCustom(mode === 'custom');
      setDraft({ start: customStart, end: customEnd });
    }
  };
  const pick = (id) => {
    if (id === 'custom') {
      setCustom(true);
      return;
    }
    onModeChange(id);
    setOpen(false);
  };
  const applyCustom = () => {
    if (!draft.start) return;
    if (mode !== 'custom') onModeChange('custom');
    onCustomStart(draft.start);
    onCustomEnd(draft.end || draft.start);
    setOpen(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={onOpen}>
      <Popover.Trigger asChild>
        <button type="button" className="ax-btn ax-compare-btn" disabled={disabled} aria-label={`Compare with ${label}`}>
          <span className="ax-compare-vs">vs</span>
          {label}
          <ChevronDown size={14} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={`ax-pop${custom ? ' ax-date-pop' : ''}`} align="end" sideOffset={6} collisionPadding={12}>
          <div className="ax-pop-label">Compare with</div>
          {COMPARE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ax-pop-item"
              aria-pressed={m.id === 'custom' ? custom : (!custom && mode === m.id)}
              onClick={() => pick(m.id)}
            >
              <span className="ax-pop-item-text">{m.label}</span>
              {(m.id === 'custom' ? custom : (!custom && mode === m.id)) ? <Check size={14} aria-hidden /> : null}
            </button>
          ))}
          {custom && (
            <>
              <div className="ax-pop-sep" />
              <RangeCalendar
                start={draft.start}
                end={draft.end}
                min={minDate}
                max={maxDate}
                onChange={(s, e) => setDraft({ start: s, end: e })}
              />
              <div className="ax-date-foot">
                <span className="ax-date-sel" />
                <button type="button" className="ax-btn" onClick={() => setOpen(false)}>Cancel</button>
                <button type="button" className="ax-btn is-primary" disabled={!draft.start} onClick={applyCustom}>Apply</button>
              </div>
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
