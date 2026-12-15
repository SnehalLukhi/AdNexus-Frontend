import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import clsx from 'clsx';

// Pickers inside a dialog (multi-select lists, Radix popovers) render in their own portal on <body>,
// outside the dialog. Clicks there are not "outside the dialog", and Escape closes the picker only.
const DIALOG_POPUPS = '.ms-menu-portal, [data-radix-popper-content-wrapper], .ax-keep-open';
function ignorePopupInteraction(e) {
  const t = e.target;
  if (t && typeof t.closest === 'function' && t.closest(DIALOG_POPUPS)) e.preventDefault();
}
function keepOpenWhilePopupOpen(e) {
  if (document.querySelector(DIALOG_POPUPS)) e.preventDefault();
}

/**
 * The one dialog frame for the app: a fixed header (title + close), a body that scrolls on its own,
 * and a fixed footer for the actions (secondary first, primary last, right-aligned).
 * Styles: styles/system/modal.css. On phones it becomes a bottom sheet.
 */
export default function Modal({ open, title, onClose, footer, children, width = 480, className = '' }) {
  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose?.(); }}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                className="ax-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </Dialog.Overlay>
            {/* Radix renders Overlay and Content as siblings inside the portal (not nested),
                so centering lives on this wrapper, not on the overlay. */}
            <div className="ax-modal-center">
              <Dialog.Content
                asChild
                aria-describedby={undefined}
                onInteractOutside={ignorePopupInteraction}
                onEscapeKeyDown={keepOpenWhilePopupOpen}
              >
                <motion.div
                  className={clsx('ax-modal', className)}
                  style={{ '--ax-modal-w': `${width}px` }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                >
                  <header className="ax-modal-head">
                    <Dialog.Title className="ax-modal-title">{title}</Dialog.Title>
                    <Dialog.Close className="ax-modal-close" aria-label="Close">
                      <X size={16} strokeWidth={2} aria-hidden />
                    </Dialog.Close>
                  </header>
                  <div className="ax-modal-body">{children}</div>
                  {footer && <footer className="ax-modal-foot">{footer}</footer>}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

/** A titled group of fields inside a modal. Groups are divided by a hairline, not boxed. */
export function ModalSection({ title, aside = null, children, className = '' }) {
  return (
    <section className={clsx('ax-msec', className)}>
      {title ? (
        <div className="ax-msec-head">
          <h3 className="ax-msec-title">{title}</h3>
          {aside}
        </div>
      ) : null}
      <div className="ax-msec-body">{children}</div>
    </section>
  );
}
