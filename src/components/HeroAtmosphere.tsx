import React, { useEffect, useRef } from 'react';

interface PixelCluster {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  cells: Array<[number, number]>;
  alpha: number;
}

const CLUSTER_SHAPES: Array<Array<[number, number]>> = [
  // Gentle drifting pixel-mosaic flock / alpine ridge motif
  [
    [0, 1], [1, 0], [1, 1], [2, 1], [2, 2], [3, 1], [4, 0],
  ],
  [
    [0, 2], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 1], [4, 2], [5, 1],
  ],
  [
    [0, 0], [1, 1], [2, 1], [2, 2], [3, 2], [4, 1],
  ],
  [
    [0, 1], [1, 1], [2, 0], [2, 1], [3, 1], [3, 2], [4, 1], [5, 0],
  ],
];

/**
 * Calm, subtle animated pixel-grid & atmospheric gradient canvas for the landing hero.
 * Respects prefers-reduced-motion and preserves crisp WCAG contrast on #F6F4EF.
 */
export const HeroAtmosphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const gridStep = 18;
    const clusters: PixelCluster[] = [];

    const initClusters = (w: number, h: number) => {
      clusters.length = 0;
      const count = Math.max(8, Math.min(16, Math.floor((w * h) / 55000)));
      for (let i = 0; i < count; i++) {
        clusters.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: 0.18 + Math.random() * 0.28,
          vy: (Math.random() - 0.5) * 0.08,
          size: 5,
          cells: CLUSTER_SHAPES[i % CLUSTER_SHAPES.length],
          alpha: 0.25 + Math.random() * 0.35,
        });
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, rect.width);
      height = Math.max(320, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initClusters(width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;

    const drawFrame = () => {
      tick += 0.008;
      ctx.clearRect(0, 0, width, height);

      // Soft breathing pine-mist and warm stone atmospheric wash
      const shiftX = Math.sin(tick * 0.7) * (width * 0.06);
      const shiftY = Math.cos(tick * 0.5) * (height * 0.04);

      const leftWash = ctx.createRadialGradient(
        width * 0.18 + shiftX,
        height * 0.38 + shiftY,
        20,
        width * 0.18 + shiftX,
        height * 0.38 + shiftY,
        width * 0.52
      );
      leftWash.addColorStop(0, 'rgba(31, 78, 61, 0.11)');
      leftWash.addColorStop(0.55, 'rgba(205, 224, 214, 0.22)');
      leftWash.addColorStop(1, 'rgba(246, 244, 239, 0)');
      ctx.fillStyle = leftWash;
      ctx.fillRect(0, 0, width, height);

      const rightWash = ctx.createRadialGradient(
        width * 0.84 - shiftX,
        height * 0.32 - shiftY,
        20,
        width * 0.84 - shiftX,
        height * 0.32 - shiftY,
        width * 0.48
      );
      rightWash.addColorStop(0, 'rgba(31, 78, 61, 0.12)');
      rightWash.addColorStop(0.5, 'rgba(218, 229, 224, 0.24)');
      rightWash.addColorStop(1, 'rgba(246, 244, 239, 0)');
      ctx.fillStyle = rightWash;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural hairline grid
      ctx.strokeStyle = 'rgba(31, 78, 61, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += gridStep) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += gridStep) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Gently drifting pixel-mosaic accents snapped to grid
      for (const c of clusters) {
        if (!prefersReduced) {
          c.x += c.vx;
          c.y += c.vy;
          if (c.x > width + 80) c.x = -80;
          if (c.y < -40) c.y = height + 40;
          if (c.y > height + 40) c.y = -40;
        }

        const baseCol = Math.floor(c.x / gridStep) * gridStep;
        const baseRow = Math.floor(c.y / gridStep) * gridStep;

        for (const [dx, dy] of c.cells) {
          const px = baseCol + dx * (c.size + 1);
          const py = baseRow + dy * (c.size + 1);
          ctx.fillStyle = `rgba(255, 255, 255, ${c.alpha + 0.28})`;
          ctx.fillRect(px, py, c.size, c.size);
          ctx.fillStyle = `rgba(31, 78, 61, ${c.alpha * 0.22})`;
          ctx.fillRect(px, py, c.size, c.size);
        }
      }

      if (!prefersReduced) {
        animId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div
        className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#F6F4EF] to-transparent"
      />
    </div>
  );
};
