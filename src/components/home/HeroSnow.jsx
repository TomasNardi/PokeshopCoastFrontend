'use client';
import { useEffect, useRef } from 'react';

/**
 * Nieve sobre la imagen del hero, por detrás del texto. Un solo <canvas>:
 * no agrega nodos por copo ni toca el layout.
 *
 * Tres capas de profundidad: los copos lejanos son chicos, lentos y apagados;
 * los cercanos, grandes, rápidos y desenfocados. `per` es cuántos px² de hero
 * hay por copo (así la densidad es la misma en mobile y en pantallas anchas).
 * Radios en px, velocidades en px/s.
 */
const LAYERS = [
  { per: 6500, radius: [1.3, 2.2], speed: [20, 34], sway: 10, alpha: [0.4, 0.65], core: 0.45 },
  { per: 11000, radius: [2.6, 4.4], speed: [38, 58], sway: 18, alpha: [0.65, 0.95], core: 0.4 },
  { per: 48000, radius: [6, 11], speed: [66, 95], sway: 30, alpha: [0.25, 0.45], core: 0.1 },
];
const WIND = 7; // deriva general hacia la derecha, px/s
const MARGIN = 40; // los copos entran y salen fuera de cuadro

const between = ([min, max]) => min + Math.random() * (max - min);
const wrap = (value, size) => ((value % size) + size) % size;

/** Copo: círculo blanco de borde suave, dibujado una vez y reutilizado. */
function createSprite(core) {
  const sprite = document.createElement('canvas');
  sprite.width = 32;
  sprite.height = 32;
  const ctx = sprite.getContext('2d');
  if (!ctx) return null;
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(core, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  return sprite;
}

function createFlakes(width, height) {
  return LAYERS.flatMap((layer) => {
    const sprite = createSprite(layer.core);
    if (!sprite) return [];
    return Array.from({ length: Math.round((width * height) / layer.per) }, () => ({
      sprite,
      // Ya repartidos por todo el hero: el primer frame sale nevando.
      x: Math.random() * (width + MARGIN * 2),
      y: Math.random() * (height + MARGIN * 2),
      radius: between(layer.radius),
      speed: between(layer.speed),
      alpha: between(layer.alpha),
      sway: layer.sway * (0.5 + Math.random() * 0.5),
      swaySpeed: 0.4 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    }));
  });
}

export default function HeroSnow() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let width = 0;
    let height = 0;
    let flakes = [];
    let raf = 0;
    let last = 0;
    let time = 0;
    let visible = false;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const x = wrap(f.x + WIND * time + Math.sin(time * f.swaySpeed + f.phase) * f.sway, width + MARGIN * 2) - MARGIN;
        const y = wrap(f.y + f.speed * time, height + MARGIN * 2) - MARGIN;
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(f.sprite, x - f.radius, y - f.radius, f.radius * 2, f.radius * 2);
      }
    };

    const tick = (now) => {
      // Tope por frame: al volver de una pausa la nieve sigue, no pega un salto.
      time += Math.min((now - last) / 1000, 0.05);
      last = now;
      draw();
      raf = requestAnimationFrame(tick);
    };

    // Solo anima con el hero en pantalla (con la pestaña oculta, rAF ya frena solo).
    const sync = () => {
      const run = visible && width > 0 && height > 0;
      if (run && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const resize = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = w;
      height = h;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      flakes = createFlakes(w, h);
      draw();
      sync();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    visibility.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="hero__snow" aria-hidden="true" />;
}
