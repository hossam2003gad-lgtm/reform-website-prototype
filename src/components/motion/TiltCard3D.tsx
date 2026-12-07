import React, { useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
}

export function TiltCard3D({ children, className = '' }: TiltCard3DProps) {
  const prefersReduced = useReducedMotion();
  const [style, setStyle] = useState<{ rx: number; ry: number; gx: number; gy: number }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setStyle({
      rx: -(y - 0.5) * 9,
      ry: (x - 0.5) * 9,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const handleLeave = () => {
    setStyle({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div className="perspective-1200 h-full">
      <div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          transform: `rotateX(${style.rx}deg) rotateY(${style.ry}deg) translateZ(0)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms ease',
          backgroundImage: `radial-gradient(circle at ${style.gx}% ${style.gy}%, rgba(232, 155, 20, 0.08), transparent 55%)`,
        }}
        className={`preserve-3d relative h-full rounded-2xl border border-border-subtle bg-surface shadow-card hover:shadow-card-hover ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
