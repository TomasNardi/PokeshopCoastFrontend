'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getServices } from '@/services/container';
import { isAlwaysOpen } from '@/config/alwaysOpen';
import MaintenancePage from './MaintenancePage';

const CHECK_EVERY_MS = 20_000;

/**
 * «Sitio activo» del admin, al instante. Las páginas pueden venir de la cache
 * de la CDN: al abrir, al navegar y al volver a la pestaña se le pregunta al
 * backend. Si la tienda se cerró, el mantenimiento tapa todo.
 * Falla abierto: si el backend no responde, la tienda sigue.
 */
export default function SiteGate() {
  const pathname = usePathname();
  const [closed, setClosed] = useState(null);

  useEffect(() => {
    let active = true;
    let last = 0;
    const check = async () => {
      if (document.visibilityState === 'hidden' || Date.now() - last < CHECK_EVERY_MS) return;
      last = Date.now();
      const config = await getServices().engagement.getSiteConfig();
      if (active) setClosed(config?.is_active === false ? config : null);
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, [pathname]);

  const covered = Boolean(closed) && !isAlwaysOpen(pathname);
  useEffect(() => {
    if (!covered) return undefined;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [covered]);

  if (!covered) return null;
  return (
    <div className="fixed inset-0 z-[99999] overflow-y-auto bg-black">
      <MaintenancePage title={closed.maintenance_title} message={closed.maintenance_message} />
    </div>
  );
}

const REOPEN_PARAM = 'reabrir';

/**
 * Al revés: la página de mantenimiento quedó en la cache pero la tienda ya
 * abrió. Se recarga con un parámetro único, que la CDN no tiene guardado.
 */
export function ReopenCheck() {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(REOPEN_PARAM)) return;
    fetchIsOpen().then((open) => {
      if (!open) return;
      url.searchParams.set(REOPEN_PARAM, String(Date.now()));
      window.location.replace(url);
    });
  }, []);
  return null;
}

/** Acá un error cuenta como cerrado: ante la duda no se recarga. */
const fetchIsOpen = async () => {
  try {
    return (await getServices().engagement.getSiteConfig({ strict: true }))?.is_active === true;
  } catch {
    return false;
  }
};
