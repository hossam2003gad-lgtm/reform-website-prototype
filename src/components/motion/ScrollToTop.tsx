import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export interface ScrollToTopProps {
  smooth?: boolean;
}

/**
 * Resets window scroll position on route transitions.
 * Preserves in-page `#hash` anchor scrolling when a target element exists,
 * and respects OS / toolbar reduced-motion preferences.
 */
export function ScrollToTop({ smooth = false }: ScrollToTopProps): null {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-motion') === 'reduced';

    if (hash) {
      const targetId = decodeURIComponent(hash.slice(1));
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
        return;
      }
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: smooth && !prefersReduced ? 'smooth' : 'auto',
    });
  }, [pathname, hash, smooth]);

  return null;
}
