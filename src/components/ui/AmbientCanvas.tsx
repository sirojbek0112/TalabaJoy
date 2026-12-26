import { useEffect, useRef } from 'react';

export function AmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particleCount = Math.min(36, Math.max(16, Math.floor(width / 46)));
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.16,
      vy: (Math.random() - 0.5) * 0.14,
      hue: Math.random() > 0.45 ? '139, 92, 246' : '56, 189, 248',
      alpha: Math.random() * 0.35 + 0.12,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -top-40 left-[12%] h-[520px] w-[520px] rounded-full bg-[#8B5CF6]/14 blur-[130px] animate-drift-slow" />
      <div className="absolute top-[22%] -right-32 h-[460px] w-[460px] rounded-full bg-[#38BDF8]/10 blur-[120px] animate-drift-reverse" />
      <div className="absolute bottom-[-180px] left-[38%] h-[420px] w-[420px] rounded-full bg-[#6D28D9]/10 blur-[130px] animate-drift-slow" />
      <div className="absolute inset-0 bg-subtle-grid opacity-55" />
      <canvas ref={canvasRef} className="h-full w-full opacity-70" />
    </div>
  );
}
