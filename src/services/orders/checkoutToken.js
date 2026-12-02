// Token del checkout pendiente (carrito abandonado). Sobrevive recargas.
// Lo usan el checkout (al guardar) y CartReminderSync (cuando cambia el carrito).
export const CHECKOUT_TOKEN_KEY = 'pokeshop:checkout-token';

export function readCheckoutToken() {
  try {
    return window.localStorage.getItem(CHECKOUT_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function writeCheckoutToken(token) {
  try {
    if (token) window.localStorage.setItem(CHECKOUT_TOKEN_KEY, token);
    else window.localStorage.removeItem(CHECKOUT_TOKEN_KEY);
  } catch {
    /* sin storage: el recordatorio igual sale, solo no se reusa el token */
  }
}
