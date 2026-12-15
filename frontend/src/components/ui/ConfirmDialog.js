import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Yes / No confirm dialog, in the shared dialog frame (styles/system/modal.css).
 * Use via confirmDialog() from hooks/useConfirmDialog, or render directly.
 */
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  yesLabel = 'Yes',
  noLabel = 'No',
  danger = false,
  onYes,
  onNo,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onNo?.();
      if (e.key === 'Enter') onYes?.();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onYes, onNo]);

  if (!open) return null;

  return (
    <>
      <div className="ax-modal-overlay" role="presentation" />
      <div className="ax-modal-center" onMouseDown={onNo} role="presentation">
        <div
          className="ax-modal ax-modal--compact ax-modal--confirm"
          style={{ '--ax-modal-w': '420px' }}
          onMouseDown={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <header className="ax-modal-head">
            <h2 className="ax-modal-title" id="confirm-dialog-title">{title || 'Are you sure?'}</h2>
            <button type="button" className="ax-modal-close" onClick={onNo} aria-label="Close">
              <X size={16} strokeWidth={2} aria-hidden />
            </button>
          </header>
          {message ? <div className="ax-modal-body">{message}</div> : null}
          <footer className="ax-modal-foot">
            <button type="button" className="ui-btn ui-btn-secondary" onClick={onNo}>
              {noLabel}
            </button>
            <button type="button" className={`ui-btn ${danger ? 'ui-btn-danger' : 'ui-btn-primary'}`} onClick={onYes} autoFocus>
              {yesLabel}
            </button>
          </footer>
        </div>
      </div>
    </>
  );
}
