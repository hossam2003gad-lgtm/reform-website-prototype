import { useEffect } from 'react';

/**
 * Reference-counted document body scroll lock.
 * Prevents nested modals and drawers from unlocking body scroll prematurely
 * and compensates desktop scrollbar width to avoid horizontal layout shift.
 */

let activeLocks = 0;
let savedOverflow = '';
let savedPaddingInlineEnd = '';

export function lockBodyScroll(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  if (activeLocks === 0) {
    const body = document.body;
    savedOverflow = body.style.overflow;
    savedPaddingInlineEnd = body.style.paddingInlineEnd;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingInlineEnd = `${scrollbarWidth}px`;
    }
  }

  activeLocks += 1;
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined') return;
  if (activeLocks <= 0) return;

  activeLocks -= 1;
  if (activeLocks === 0) {
    const body = document.body;
    body.style.overflow = savedOverflow;
    body.style.paddingInlineEnd = savedPaddingInlineEnd;
  }
}

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [locked]);
}
