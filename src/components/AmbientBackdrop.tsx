import { useEffect, useRef } from 'react';

interface CrystalPrism {
  kind: 'pyramid' | 'cosmicCube' | 'glassSlab' | 'sphere';
  baseX: number;
  baseY: number;
  size: number;
  floatAmp: number;
  floatSpeed: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  depth: number;
}

/**
 * High-key crystalline architectural studio canvas with continuous video-like
 * floating 3D refractive glass pyramids, cosmic-core cubes, bevelled glass
 * slabs, crystal spheres, and stepped alabaster plinths.
 */
export function AmbientBackdrop({ subtle = false }: { subtle?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Hero crystalline studio objects weighted toward the right & center-right
    const objects: CrystalPrism[] = [
      // Large iridescent background glass slab (top-right)
      {
        kind: 'glassSlab',
        baseX: 0.77,
        baseY: 0.25,
        size: 165,
        floatAmp: 14,
        floatSpeed: 0.00075,
        phase: 0.3,
        rot: -0.26,
        rotSpeed: 0.00018,
        depth: 0.65,
      },
      // Cosmic-core refractive cube (center)
      {
        kind: 'cosmicCube',
        baseX: 0.42,
        baseY: 0.49,
        size: 112,
        floatAmp: 16,
        floatSpeed: 0.00095,
        phase: 1.4,
        rot: 0.32,
        rotSpeed: -0.00022,
        depth: 1.0,
      },
      // Second cosmic-core cube (left-center subtle)
      {
        kind: 'cosmicCube',
        baseX: 0.25,
        baseY: 0.43,
        size: 86,
        floatAmp: 12,
        floatSpeed: 0.00085,
        phase: 2.9,
        rot: -0.45,
        rotSpeed: 0.0002,
        depth: 0.75,
      },
      // Tall crystalline glass pyramid (center-right)
      {
        kind: 'pyramid',
        baseX: 0.59,
        baseY: 0.47,
        size: 132,
        floatAmp: 18,
        floatSpeed: 0.0009,
        phase: 0.8,
        rot: 0.05,
        rotSpeed: 0.00015,
        depth: 1.1,
      },
      // Secondary upright glass slab (upper-center)
      {
        kind: 'glassSlab',
        baseX: 0.39,
        baseY: 0.17,
        size: 76,
        floatAmp: 10,
        floatSpeed: 0.001,
        phase: 3.7,
        rot: 0.42,
        rotSpeed: -0.0002,
        depth: 0.7,
      },
      // Lower-right thin refractive pane
      {
        kind: 'glassSlab',
        baseX: 0.86,
        baseY: 0.63,
        size: 82,
        floatAmp: 11,
        floatSpeed: 0.00105,
        phase: 4.5,
        rot: -0.58,
        rotSpeed: 0.00025,
        depth: 0.8,
      },
      // Floating crystal spheres
      {
        kind: 'sphere',
        baseX: 0.71,
        baseY: 0.68,
        size: 32,
        floatAmp: 14,
        floatSpeed: 0.0012,
        phase: 1.9,
        rot: 0,
        rotSpeed: 0,
        depth: 1.0,
      },
      {
        kind: 'sphere',
        baseX: 0.77,
        baseY: 0.73,
        size: 22,
        floatAmp: 16,
        floatSpeed: 0.00135,
        phase: 3.1,
        rot: 0,
        rotSpeed: 0,
        depth: 0.9,
      },
      {
        kind: 'sphere',
        baseX: 0.83,
        baseY: 0.68,
        size: 16,
        floatAmp: 12,
        floatSpeed: 0.0011,
        phase: 0.4,
        rot: 0,
        rotSpeed: 0,
        depth: 0.85,
      },
    ];

    const drawArchitecturalStairs = () => {
      ctx.save();
      const stepCount = 5;
      for (let i = 0; i < stepCount; i++) {
        const x = width * (0.28 + i * 0.075);
        const y = height * (0.1 + i * 0.085);
        const w = width * 0.56;
        const h = height * 0.14;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.46);

        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        grad.addColorStop(0.55, 'rgba(232, 239, 249, 0.56)');
        grad.addColorStop(1, 'rgba(203, 213, 225, 0.36)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Crisp illuminated edge
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(0, 0, w, h);
        ctx.restore();
      }
      ctx.restore();
    };

    const drawPyramid = (x: number, y: number, size: number, rot: number, t: number) => {
      const shimmer = 0.5 + 0.5 * Math.sin(t * 0.0014);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      const apex = { x: 0, y: -size * 0.95 };
      const left = { x: -size * 0.72, y: size * 0.62 };
      const mid = { x: -size * 0.06, y: size * 0.78 };
      const right = { x: size * 0.76, y: size * 0.54 };

      // Soft studio floor shadow
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(size * 0.08, size * 0.82, size * 0.72, size * 0.16, -0.08, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.fill();
      ctx.restore();

      // Left prism facet (cool ice-blue + rainbow dispersion)
      ctx.beginPath();
      ctx.moveTo(apex.x, apex.y);
      ctx.lineTo(left.x, left.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.closePath();
      const leftGrad = ctx.createLinearGradient(apex.x, apex.y, left.x, mid.y);
      leftGrad.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
      leftGrad.addColorStop(0.55, `rgba(125, 211, 252, ${0.32 + shimmer * 0.14})`);
      leftGrad.addColorStop(1, 'rgba(165, 180, 252, 0.42)');
      ctx.fillStyle = leftGrad;
      ctx.fill();

      // Right prism facet (bright crystalline specular reflection)
      ctx.beginPath();
      ctx.moveTo(apex.x, apex.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(right.x, right.y);
      ctx.closePath();
      const rightGrad = ctx.createLinearGradient(apex.x, apex.y, right.x, right.y);
      rightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      rightGrad.addColorStop(0.6, 'rgba(186, 230, 253, 0.36)');
      rightGrad.addColorStop(1, 'rgba(196, 181, 253, 0.34)');
      ctx.fillStyle = rightGrad;
      ctx.fill();

      // Iridescent inner edge highlights
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(apex.x, apex.y);
      ctx.lineTo(left.x, left.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(right.x, right.y);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(apex.x, apex.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    };

    const drawCosmicCube = (x: number, y: number, size: number, rot: number, t: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      // Soft studio drop shadow
      ctx.beginPath();
      ctx.ellipse(size * 0.12, size * 0.9, size * 0.72, size * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.fill();

      // Outer refractive hexagon silhouette
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        pts.push({ x: Math.cos(a) * size, y: Math.sin(a) * size });
      }

      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();

      const outerGrad = ctx.createLinearGradient(-size, -size, size, size);
      outerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.84)');
      outerGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.42)');
      outerGrad.addColorStop(1, 'rgba(199, 210, 254, 0.5)');
      ctx.fillStyle = outerGrad;
      ctx.fill();

      // Deep indigo/violet cosmic core inside the glass prism
      const coreRadius = size * 0.54;
      const coreGrad = ctx.createRadialGradient(
        Math.sin(t * 0.001) * 4,
        Math.cos(t * 0.0012) * 4,
        coreRadius * 0.1,
        0,
        0,
        coreRadius
      );
      coreGrad.addColorStop(0, 'rgba(15, 23, 42, 0.88)');
      coreGrad.addColorStop(0.45, 'rgba(49, 46, 129, 0.72)');
      coreGrad.addColorStop(0.8, 'rgba(59, 130, 246, 0.28)');
      coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      // Tiny luminous sparkles inside cosmic core
      for (let s = 0; s < 10; s++) {
        const sa = s * 1.37 + t * 0.0003;
        const sr = (s / 10) * coreRadius * 0.68;
        ctx.fillStyle = `rgba(224, 242, 254, ${0.45 + 0.35 * Math.sin(t * 0.002 + s)})`;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp refractive facet ribs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();

      for (let i = 0; i < 6; i += 2) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawGlassSlab = (x: number, y: number, size: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      const w = size * 1.45;
      const h = size * 0.92;

      const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      grad.addColorStop(0.38, 'rgba(186, 230, 253, 0.3)');
      grad.addColorStop(0.72, 'rgba(196, 181, 253, 0.3)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.78)');

      ctx.fillStyle = grad;
      ctx.fillRect(-w / 2, -h / 2, w, h);

      // Bevelled edge highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-w / 2, -h / 2, w, h);

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);

      ctx.restore();
    };

    const drawCrystalSphere = (x: number, y: number, r: number) => {
      ctx.save();
      ctx.translate(x, y);

      // Soft shadow
      ctx.beginPath();
      ctx.ellipse(r * 0.15, r * 1.1, r * 0.85, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.fill();

      const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      grad.addColorStop(0.45, 'rgba(224, 242, 254, 0.55)');
      grad.addColorStop(0.85, 'rgba(165, 180, 252, 0.42)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.82)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    };

    let rafId = 0;

    const renderFrame = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = subtle ? 0.55 : 1;

      drawArchitecturalStairs();

      const t = prefersReducedMotion ? 0 : time;

      for (const obj of objects) {
        const floatY = Math.sin(t * obj.floatSpeed + obj.phase) * obj.floatAmp;
        const floatX = Math.cos(t * obj.floatSpeed * 0.7 + obj.phase) * (obj.floatAmp * 0.45);
        const cx = obj.baseX * width + floatX;
        const cy = obj.baseY * height + floatY;
        const currentRot = obj.rot + Math.sin(t * 0.0005 + obj.phase) * 0.06 + t * obj.rotSpeed;

        // Scale slightly with viewport width so mobile stays clean
        const scale = Math.max(0.52, Math.min(1.12, width / 1360));
        const s = obj.size * scale;

        if (obj.kind === 'glassSlab') {
          drawGlassSlab(cx, cy, s, currentRot);
        } else if (obj.kind === 'cosmicCube') {
          drawCosmicCube(cx, cy, s, currentRot, t);
        } else if (obj.kind === 'pyramid') {
          drawPyramid(cx, cy, s, currentRot, t);
        } else if (obj.kind === 'sphere') {
          drawCrystalSphere(cx, cy, s);
        }
      }

      if (!prefersReducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else if (!prefersReducedMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [subtle]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="lumora-aura-blob lumora-aura-1" />
      <div className="lumora-aura-blob lumora-aura-2" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* Measured light scrim on left side so dark obsidian headline stays ultra-sharp */}
      <div
        className={`absolute inset-0 ${
          subtle
            ? 'bg-gradient-to-b from-[#EEF3F9]/60 via-[#EEF3F9]/55 to-white/75'
            : 'bg-gradient-to-r from-[#EEF3F9]/75 via-[#EEF3F9]/20 to-transparent'
        }`}
      />
    </div>
  );
}
