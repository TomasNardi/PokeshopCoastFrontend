/**
 * Precio y stock en vivo
 * ======================
 * Las páginas públicas se sirven desde la cache de la CDN (next.config.mjs) y
 * pueden tener unos minutos. Lo que define una compra —precio y stock— se
 * vuelve a pedir desde el navegador directo al backend, sin gastar Vercel.
 *
 * Todas las cards que se montan juntas salen en un solo pedido. Si el backend
 * falla, queda lo que vino en la página (el checkout valida igual).
 */
const FIELDS = ['price_ars', 'final_price', 'discount_percent', 'in_stock', 'stock_quantity'];
/** Lo que el backend ya no devuelve (pausado o borrado) no se puede vender: misma regla que el carrito. */
const GONE = Object.freeze({ in_stock: false, stock_quantity: 0 });
const BATCH_SIZE = 12;

const pick = (product) => Object.fromEntries(FIELDS.filter((key) => key in product).map((key) => [key, product[key]]));

export function createLiveCommerce(fetchByIds, { freshMs = 20_000, waitMs = 30 } = {}) {
  const known = new Map(); // id → { at, promise }
  let queue = new Map(); // id → { resolve, reject }
  let timer = null;

  async function flush() {
    const batch = [...queue.entries()];
    queue = new Map();
    timer = null;
    for (let i = 0; i < batch.length; i += BATCH_SIZE) {
      const part = batch.slice(i, i + BATCH_SIZE);
      fetchByIds(part.map(([id]) => id)).then(
        (products) => {
          const byId = new Map(products.map((p) => [p.id, p]));
          part.forEach(([id, { resolve }]) => resolve(byId.has(id) ? pick(byId.get(id)) : GONE));
        },
        (error) => part.forEach(([id, { reject }]) => {
          known.delete(id);
          reject(error);
        })
      );
    }
  }

  return function load(id, { force = false } = {}) {
    const last = known.get(id);
    if (last && (queue.has(id) || (!force && Date.now() - last.at < freshMs))) return last.promise;
    const promise = new Promise((resolve, reject) => queue.set(id, { resolve, reject }));
    known.set(id, { at: Date.now(), promise });
    timer ||= setTimeout(flush, waitMs);
    return promise;
  };
}
