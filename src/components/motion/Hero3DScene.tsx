import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ShieldCheck, Globe2, Sparkles, Database } from 'lucide-react';
import { useI18n } from '@/i18n';

export function Hero3DScene() {
  const { dict } = useI18n();
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let angle = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const nodes = Array.from({ length: 42 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 42);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return { phi, theta, size: 1.8 + (i % 3) * 0.7 };
    });

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.34;
      const tiltX = pointerRef.current.y * 0.35;
      const tiltY = angle + pointerRef.current.x * 0.45;

      // Ambient golden glow
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.45);
      glow.addColorStop(0, 'rgba(232, 155, 20, 0.24)');
      glow.addColorStop(0.6, 'rgba(232, 155, 20, 0.06)');
      glow.addColorStop(1, 'rgba(12, 30, 51, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // 3D Torus Orbital Rings (REFORM emblem inspired)
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const ringTilt = (ring - 1) * 0.42;
        for (let step = 0; step <= 96; step++) {
          const t = (step / 96) * Math.PI * 2;
          const x0 = Math.cos(t) * radius * (1 + ring * 0.08);
          const y0 = Math.sin(t) * radius * 0.44;
          const z0 = Math.sin(t) * radius * 0.75;

          const x1 = x0 * Math.cos(tiltY) - z0 * Math.sin(tiltY);
          const z1 = x0 * Math.sin(tiltY) + z0 * Math.cos(tiltY);
          const y1 = y0 * Math.cos(tiltX + ringTilt) - z1 * Math.sin(tiltX + ringTilt);
          const z2 = y0 * Math.sin(tiltX + ringTilt) + z1 * Math.cos(tiltX + ringTilt);

          const scale = 360 / (360 + z2);
          const px = cx + x1 * scale;
          const py = cy + y1 * scale;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle =
          ring === 0
            ? 'rgba(245, 179, 53, 0.85)'
            : ring === 1
              ? 'rgba(255, 255, 255, 0.28)'
              : 'rgba(30, 107, 82, 0.55)';
        ctx.lineWidth = ring === 0 ? 2.4 : 1.2;
        ctx.stroke();
      }

      // 3D Sphere Nodes + Connections
      const projected = nodes.map((n) => {
        const x0 = radius * 0.78 * Math.sin(n.phi) * Math.cos(n.theta);
        const y0 = radius * 0.78 * Math.cos(n.phi);
        const z0 = radius * 0.78 * Math.sin(n.phi) * Math.sin(n.theta);

        const x1 = x0 * Math.cos(tiltY * 0.8) - z0 * Math.sin(tiltY * 0.8);
        const z1 = x0 * Math.sin(tiltY * 0.8) + z0 * Math.cos(tiltY * 0.8);
        const y1 = y0 * Math.cos(tiltX) - z1 * Math.sin(tiltX);
        const z2 = y0 * Math.sin(tiltX) + z1 * Math.cos(tiltX);

        const scale = 360 / (360 + z2);
        return {
          x: cx + x1 * scale,
          y: cy + y1 * scale,
          z: z2,
          size: n.size * scale,
          alpha: Math.max(0.18, Math.min(0.95, (radius - z2) / (2 * radius) + 0.35)),
        };
      });

      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].x - projected[j].x;
          const dy = projected[i].y - projected[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius * 0.52) {
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.strokeStyle = `rgba(245, 179, 53, ${(1 - dist / (radius * 0.52)) * 0.24})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      projected
        .sort((a, b) => b.z - a.z)
        .forEach((pt, idx) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fillStyle =
            idx % 4 === 0
              ? `rgba(245, 179, 53, ${pt.alpha})`
              : `rgba(255, 255, 255, ${pt.alpha * 0.85})`;
          ctx.fill();
        });

      if (!prefersReduced) {
        angle += 0.0055;
        rafId = requestAnimationFrame(render);
      }
    };

    render();
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReduced]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerRef.current = { x: nx, y: ny };
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="perspective-1200 relative h-[460px] sm:h-[430px] w-full select-none"
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="preserve-3d relative h-full w-full rounded-3xl border border-white/15 bg-gradient-to-br from-[#0e2642]/95 via-[#091a2e]/95 to-[#06101e] shadow-floating overflow-hidden"
      >
        {/* Interactive 3D Canvas Sphere & Orbital Ring */}
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        {/* Floating 3D Layer Top Badge */}
        <div className="depth-layer-1 absolute top-5 start-5 end-5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>3D Interactive Core • 7 Locales</span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 backdrop-blur-md">
            <Globe2 className="h-3.5 w-3.5" />
            <span>AR RTL ↔ EN/FR/ES/IT/DE/TR</span>
          </div>
        </div>

        {/* Center REFORM 3D Seal */}
        <div className="depth-layer-2 pointer-events-none absolute inset-x-0 top-[26%] sm:inset-0 flex items-center justify-center">
          <div className="rounded-2xl border border-white/15 bg-[#0c1e33]/75 px-5 py-3 text-center backdrop-blur-md shadow-lg">
            <div className="text-xs font-bold tracking-[0.22em] text-amber-300 uppercase">REFORM PALESTINE</div>
            <div className="mt-0.5 text-lg font-extrabold text-white">reform.ps</div>
          </div>
        </div>

        {/* Floating Bottom 3D Cards */}
        <div className="depth-layer-2 absolute bottom-4 start-4 end-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Database className="h-3.5 w-3.5" />
              <span>{dict.hero.ringTag}</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-white">{dict.hero.ringTitle}</div>
            <div className="mt-0.5 text-[11px] text-slate-300 leading-snug">{dict.hero.ringDesc}</div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{dict.hero.kualoTag}</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-white">4 RBAC Portals</div>
            <div className="mt-0.5 text-[11px] text-slate-300 leading-snug">{dict.hero.kualoDesc}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
