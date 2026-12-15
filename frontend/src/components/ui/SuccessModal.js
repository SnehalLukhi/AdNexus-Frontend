import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

/**
 * Result dialog ("User Created", "Session Ended", …) in the shared dialog frame
 * (styles/system/modal.css): title, message, one button.
 * `icon`, `iconBg` and `btnColor` are still accepted so callers need no change; the flat design
 * shows no emoji badge and uses the primary button colour.
 */
export default function SuccessModal({
  open, icon, iconBg, title = 'Successful Changes',
  children, onClose, btnLabel = 'Okay', btnColor,
}) {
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
            <div className="ax-modal-center">
              <Dialog.Content asChild aria-describedby={undefined}>
                <motion.div
                  className="ax-modal ax-modal--compact ax-modal--result"
                  style={{ '--ax-modal-w': '440px' }}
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
                  {children && <div className="ax-modal-body">{children}</div>}
                  <footer className="ax-modal-foot">
                    <button type="button" onClick={onClose} className="ui-btn ui-btn-primary">
                      {btnLabel}
                    </button>
                  </footer>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
