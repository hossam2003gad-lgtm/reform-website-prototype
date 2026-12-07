import React, { useEffect, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

export type InteractiveCard3DGlow = 'amber' | 'olive' | 'charcoal';

export interface InteractiveCard3DProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: InteractiveCard3DGlow;
  disabled?: boolean;
}

const GLOW_PALETTE: Record<InteractiveCard3DGlow, { primary: string; secondary: string }> = {
  amber: {
    primary: 'rgba(229, 154, 29, 0.16)',
    secondary: 'rgba(243, 183, 73, 0.06)',
  },
  olive: {
    primary: 'rgba(33, 99, 75, 0.14)',
    secondary: 'rgba(33, 99, 75, 0.04)',
  },
  charcoal: {
    primary: 'rgba(23, 28, 35, 0.1)',
    secondary: 'rgba(23, 28, 35, 0.03)',
  },
};

function readReducedMotionAttr(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-motion') === 'reduced';
}

function useInteractiveCardCapability(disabled: boolean): boolean {
  const osReduced = useReducedMotion();
  const [attrReduced, setAttrReduced] = useState<boolean>(() => readReducedMotionAttr());
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      setAttrReduced(readReducedMotionAttr());
      const observer = new MutationObserver(() => {
        setAttrReduced(readReducedMotionAttr());
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-motion'],
      });

      let mq: MediaQueryList | null = null;
      const updatePointer = () => setFinePointer(Boolean(mq?.matches));
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        mq = window.matchMedia('(hover: hover) and (pointer: fine)');
        updatePointer();
        mq.addEventListener?.('change', updatePointer);
      }

      return () => {
        observer.disconnect();
        mq?.removeEventListener?.('change', updatePointer);
      };
    }
    return undefined;
  }, []);

  return !disabled && !osReduced && !attrReduced && finePointer;
}

/**
 * Human-crafted subtle 3D depth card wrapper (<= 2.6deg smooth spring tilt on
 * desktop pointer hover, soft radial sheen cursor highlight, organic soft corners).
 * Automatically passive on touch devices and reduced-motion modes.
 */
export function InteractiveCard3D({
  children,
  className = '',
  glowColor = 'amber',
  disabled = false,
}: InteractiveCard3DProps) {
  const isActive = useInteractiveCardCapability(disabled);
  const [hovered, setHovered] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(25);

  const rotateX = useSpring(rawRotateX, { stiffness: 210, damping: 26, mass: 0.72 });
  const rotateY = useSpring(rawRotateY, { stiffness: 210, damping: 26, mass: 0.72 });
  const sheenX = useSpring(pointerX, { stiffness: 220, damping: 30 });
  const sheenY = useSpring(pointerY, { stiffness: 220, damping: 30 });

  const palette = GLOW_PALETTE[glowColor];
  const radialSheen = useMotionTemplate`radial-gradient(380px circle at ${sheenX}% ${sheenY}%, ${palette.primary}, ${palette.secondary} 42%, transparent 72%)`;

  if (!isActive) {
    return (
      <div className={`relative rounded-[1.75rem] ${className}`}>
        {children}
      </div>
    );
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));

    // Gentle <= 2.6deg tilt: tactile & architectural, zero dizziness
    rawRotateY.set((px - 0.5) * 5.2);
    rawRotateX.set((0.5 - py) * 5.2);
    pointerX.set(px * 100);
    pointerY.set(py * 100);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <div style={{ perspective: '1050px' }} className="h-full">
      <motion.div
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className={`relative h-full rounded-[1.75rem] will-change-transform ${className}`}
      >
        {children}

        {/* Soft Cursor-Tracked Radial Sheen */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            background: radialSheen,
            opacity: hovered ? 1 : 0,
          }}
        />
      </motion.div>
    </div>
  );
}
