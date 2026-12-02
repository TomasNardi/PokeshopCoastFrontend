'use client';
import { useEffect, useRef } from 'react';
import { getServices } from '@/services/container';
import { useCartStore } from '@/store/cartStore';
import { readCheckoutToken, writeCheckoutToken } from '@/services/orders/checkoutToken';

const SYNC_DELAY_MS = 1500;
const shape = (items) => items.map((i) => `${i.id}x${i.quantity}`).join(',');

/**
 * Carrito abandonado: si el comprador ya dejó su email en el checkout (hay
 * token), cada cambio del carrito, en cualquier página, se le avisa al
 * backend. Así el mail de recordatorio muestra lo que quedó, y si vació el
 * carrito no sale. Sin token no hace nada.
 */
export default function CartReminderSync() {
  const items = useCartStore((s) => s.items);
  const lastSent = useRef(null);

  useEffect(() => {
    const current = shape(items);
    if (lastSent.current === null) {
      lastSent.current = current; // primer render: es el carrito que el backend ya tiene
      return undefined;
    }
    if (current === lastSent.current) return undefined;
    const timer = setTimeout(async () => {
      const token = readCheckoutToken();
      if (!token) return;
      try {
        const kept = await getServices().orders.syncPendingCheckoutItems({ token, items });
        lastSent.current = current;
        if (!kept) writeCheckoutToken(null);
      } catch {
        /* nunca molesta al comprador: el próximo cambio vuelve a intentar */
      }
    }, SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [items]);

  return null;
}
