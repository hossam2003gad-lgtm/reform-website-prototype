import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  yOffset?: number;
  className?: string;
}

function isDocumentMotionReduced(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

/**
 * Calm, institutional scroll-triggered fade + subtle vertical reveal.
 * Automatically degrades to instant static rendering when OS or toolbar
 * reduced-motion preference is active.
 */
export function ScrollReveal({
  children,
  delay = 0,
  yOffset = 14,
  className = '',
}: ScrollRevealProps) {
  const osReduced = useReducedMotion();
  if (osReduced || isDocumentMotionReduced()) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
