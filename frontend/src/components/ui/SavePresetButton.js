import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  PRESET_NAME_MAX,
  saveReportPreset,
  summaryForPreset,
} from '../../utils/reportPresets';
import { validateSavedName, SAVED_NAME_RULES_HINT } from '../../utils/namePolicy';
import { showToast } from '../../hooks/useToast';

/**
 * Save current dates + filters as a named preset (Presets page only).
 * Place next to Copy link on Dashboard / Reporting.
 */
export default function SavePresetButton({
  page,
  userId,
  getSnapshot,
  disabled = false,
  variant = 'default',
  hint,
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const modalRef = useRef(null);
  const [pos, setPos] = useState(null);

  const MODAL_W = 340;
  const GAP = 8;
  const MARGIN = 16;

  const place = useCallback(() => {
    const btn = wrapRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(MODAL_W, vw - MARGIN * 2);
    let left = r.right - width;
    left = Math.max(MARGIN, Math.min(left, vw - width - MARGIN));
    const h = modalRef.current?.offsetHeight || 320;
    let top = r.bottom + GAP;
    if (top + h > vh - MARGIN && r.top - GAP - h >= MARGIN) {
      top = r.top - GAP - h;
    }
    setPos({ top, left, width });
  }, []);

  useLayoutEffect(() => {
    if (!open) { setPos(null); return undefined; }
    place();
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      const inWrap = wrapRef.current && wrapRef.current.contains(e.target);
      const inModal = modalRef.current && modalRef.current.contains(e.target);
      if (!inWrap && !inModal) {
        setOpen(false);
        setError('');
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setError('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openForm = () => {
    if (disabled) return;
    const snap = typeof getSnapshot === 'function' ? getSnapshot() : {};
    const hint = summaryForPreset(snap);
    setName(String(hint || '').slice(0, PRESET_NAME_MAX));
    setError('');
    setOpen(true);
  };

  const confirm = (e) => {
    e?.preventDefault?.();
    const snap = typeof getSnapshot === 'function' ? getSnapshot() : {};
    const trimmed = name.trim();
    const nameCheck = validateSavedName(trimmed, { maxLength: PRESET_NAME_MAX, label: 'Preset name' });
    if (!nameCheck.valid) {
      setError(nameCheck.errors[0]);
      return;
    }
    saveReportPreset(page, trimmed, snap, userId);
    setOpen(false);
    setError('');
    showToast({ message: 'Preset saved — open it from Presets' });
  };

  const defaultHint = (
    <>
      Saves <strong>filters only</strong> (not dates). Pick dates on the Presets page or on each report page.
      {' '}
      (Saved filters keep inventory only — no dates.)
    </>
  );

  const hintContent = hint || defaultHint;
  const triggerClass = {
    primary: 'btn-generate save-preset-trigger',
    ax: 'ax-btn save-preset-trigger',
  }[variant] || 'btn-reset btn-copy-link save-preset-trigger';

  return (
    <div className={`save-preset-wrap${open ? ' is-open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className={triggerClass}
        onClick={openForm}
        disabled={disabled}
        title="Save filters as a preset (Presets page)"
      >
        {variant === 'ax' ? 'Save' : 'Save preset'}
      </button>
      {open && typeof document !== 'undefined' && createPortal(
        <div
          ref={modalRef}
          className="save-preset-modal save-preset-modal--floating"
          role="dialog"
          aria-label="Save preset"
          style={{
            top: pos ? pos.top : -9999,
            left: pos ? pos.left : -9999,
            width: pos ? pos.width : MODAL_W,
            visibility: pos ? 'visible' : 'hidden',
          }}
        >
          <div className="save-preset-modal-head">
            <div className="save-preset-modal-title">Save preset</div>
            <button
              type="button"
              className="save-preset-modal-close"
              onClick={() => { setOpen(false); setError(''); }}
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <p className="save-preset-modal-hint">{hintContent}</p>
          <p className="form-note save-preset-name-rules">{SAVED_NAME_RULES_HINT}</p>
          <form onSubmit={confirm}>
            <label className="save-preset-modal-label" htmlFor="save-preset-name">
              Name
            </label>
            <input
              id="save-preset-name"
              ref={inputRef}
              type="text"
              className="saved-filters-name-input"
              placeholder="e.g. My Scan + Message pack"
              value={name}
              maxLength={PRESET_NAME_MAX}
              onChange={(ev) => {
                setName(ev.target.value.slice(0, PRESET_NAME_MAX));
                if (error) setError('');
              }}
            />
            <div className="saved-filters-name-meta">
              {name.trim().length}/{PRESET_NAME_MAX} characters
            </div>
            {error ? <div className="saved-filters-error">{error}</div> : null}
            <div className="save-preset-modal-actions">
              <button type="button" className="btn-reset" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-generate">Save</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
