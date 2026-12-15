'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MAIN_MENU } from '@/config/navigation';

/**
 * Navegación instantánea: la página a la que vas ya está descargada cuando hacés click.
 *
 * - Por intención: al pasar el mouse (60 ms, para no disparar con un roce),
 *   tocar o enfocar cualquier link interno —cards, megamenú, footer— se baja la
 *   página COMPLETA (datos incluidos), no solo el esqueleto que prefetchea
 *   <Link> por defecto en las páginas dinámicas.
 * - En reposo: las categorías del menú principal, que es a donde va casi todo
 *   el mundo desde cualquier página.
 *
 * Con ahorro de datos o 2G no hace nada. Cuenta, checkout y admin nunca: son
 * por usuario y no conviene adivinarlas.
 */
const SKIP = /^\/(admin|api|checkout|cuenta|vista-previa|desuscribirse)(\/|$)/;
// Lo que Next deja como fresco un prefetch completo (staleTimes.static): pasado eso, se vuelve a pedir.
const FRESH_MS = 60_000;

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
      if (href) hoverTimer = setTimeout(() => prefetch(href), 60);
    };
    const onIntentNow = (event) => {
      const href = internalHref(event.target);
      if (href) prefetch(href);
    };
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('touchstart', onIntentNow, { passive: true });
    document.addEventListener('focusin', onIntentNow);

    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
    const cancelIdle = window.cancelIdleCallback || clearTimeout;
    const idleId = idle(() => MAIN_MENU.forEach((item) => item.href && prefetch(item.href)), { timeout: 5000 });

    return () => {
      clearTimeout(hoverTimer);
      cancelIdle(idleId);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('touchstart', onIntentNow);
      document.removeEventListener('focusin', onIntentNow);
    };
  }, [router]);

  return null;
}
