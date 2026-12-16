'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Navegación rápida: al dejar el mouse quieto sobre un link interno se baja la
 * página completa, así el click la encuentra lista.
 *
 * Cada descarga es un render en Vercel (CPU e invocaciones), así que solo se
 * hace con intención clara:
 * - HOVER_MS de espera: recorrer la grilla con el mouse no dispara nada.
 * - Nada en touch: el dedo que scrollea toca cards todo el tiempo.
 * - Nada en reposo: antes cada visita renderizaba todas las categorías del menú.
 *
 * Con ahorro de datos o 2G no hace nada. Cuenta, checkout y admin nunca: son
 * por usuario y no conviene adivinarlas.
 */
const SKIP = /^\/(admin|api|checkout|cuenta|vista-previa|desuscribirse)(\/|$)/;
// Lo que Next deja como fresco un prefetch completo (staleTimes.static): pasado eso, se vuelve a pedir.
const FRESH_MS = 60_000;
const HOVER_MS = 200;

function internalHref(target) {
  const anchor = target?.closest?.('a[href]');
  if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return null;
  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin || SKIP.test(url.pathname)) return null;
  const href = url.pathname + url.search;
  return href === window.location.pathname + window.location.search ? null : href;
}

export default function IntentPrefetch() {
  const router = useRouter();

  useEffect(() => {
    const connection = navigator.connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return undefined;

    const seen = new Map();
    const prefetch = (href) => {
      const last = seen.get(href);
      if (last && Date.now() - last < FRESH_MS) return;
      seen.set(href, Date.now());
      try {
        router.prefetch(href, { kind: 'full' });
      } catch {
        // Un prefetch fallido no puede romper nada: el click navega igual.
      }
    };

    let hoverTimer;
    const onPointerOver = (event) => {
      if (event.pointerType === 'touch') return;
      clearTimeout(hoverTimer);
      const href = internalHref(event.target);
      if (href) hoverTimer = setTimeout(() => prefetch(href), HOVER_MS);
    };
    document.addEventListener('pointerover', onPointerOver, { passive: true });

    return () => {
      clearTimeout(hoverTimer);
      document.removeEventListener('pointerover', onPointerOver);
    };
  }, [router]);

  return null;
}
