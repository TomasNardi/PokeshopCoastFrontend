'use client';
import { useEffect, useState } from 'react';
import { getServices } from '@/services/container';
import { createLiveCommerce } from '@/services/catalog/liveCommerce';

const load = createLiveCommerce((ids) => getServices().catalog.getProductsByIds(ids));

/** El mismo producto, con precio y stock actualizados apenas responde el backend. */
export function useLiveProduct(product) {
  const id = product?.id;
  const [live, setLive] = useState(null); // { id, fields }

  useEffect(() => {
    if (!Number.isInteger(id)) return undefined;
    let active = true;
    const refresh = (options) =>
      load(id, options).then((fields) => active && setLive({ id, fields }), () => {});
    refresh();
    // Volver atrás (ej. desde Mercado Pago) o volver a la pestaña: se revisa de nuevo.
    const onPageShow = (event) => event.persisted && refresh({ force: true });
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [id]);

  return live && live.id === id ? { ...product, ...live.fields } : product;
}
