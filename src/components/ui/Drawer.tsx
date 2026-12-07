import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side?: 'start' | 'end';
  title?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  closeLabel?: string;
  hideCloseButton?: boolean;
  widthClassName?: string;
  panelClassName?: string;
}

export function Drawer({
  open,
  onClose,
  side = 'end',
  title,
  header,
  footer,
  children,
  closeLabel = 'Close',
  hideCloseButton = false,
  widthClassName = 'w-[min(420px,calc(100vw-1.5rem))]',
  panelClassName = 'bg-surface text-ink',
}: DrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;

    prevFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const rafId = requestAnimationFrame(() => {
      panelRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKeyDown);
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  const isRtl = document.documentElement.dir === 'rtl';
  const isReduced =
    Boolean(prefersReduced) ||
    document.documentElement.getAttribute('data-motion') === 'reduced';

  // Logical side positioning: `start` = left in LTR / right in RTL; `end` = right in LTR / left in RTL
  const alignClass = side === 'start' ? 'justify-start' : 'justify-end';
  const slideOffset =
    side === 'start' ? (isRtl ? '100%' : '-100%') : isRtl ? '-100%' : '100%';

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex ${alignClass}`}
          role="presentation"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: isReduced ? 0.08 : 0.18 }}
            className="fixed inset-0 bg-charcoal-brand-deep/45 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={onClose}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={isReduced ? { opacity: 0 } : { x: slideOffset }}
            animate={isReduced ? { opacity: 1 } : { x: 0 }}
            exit={isReduced ? { opacity: 0 } : { x: slideOffset }}
            transition={{ duration: isReduced ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 flex h-[100dvh] max-h-[100dvh] flex-col border-border-subtle shadow-floating outline-none pt-[env(safe-area-inset-top)] ${
              side === 'start' ? 'border-e' : 'border-s'
            } ${widthClassName} ${panelClassName}`}
          >
            {header ? (
              <div className="shrink-0">{header}</div>
            ) : (
              (title || !hideCloseButton) && (
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
                  {title ? (
                    <h2 id={titleId} className="truncate text-base font-bold">
                      {title}
                    </h2>
                  ) : (
                    <span />
                  )}
                  {!hideCloseButton && (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label={closeLabel}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle/80 text-current transition-colors hover:bg-black/5"
                    >
                      <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )
            )}

            <div className="portal-scroll flex-1 overflow-y-auto overscroll-contain">
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-border-subtle px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
