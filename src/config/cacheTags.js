/**
 * Etiquetas de la cache de la CDN. next.config.mjs las pone en cada página y
 * /api/revalidar las borra cuando el backend avisa que algo cambió.
 */
export const TAG_ALL = 'publico';
export const TAG_CATALOG = 'catalogo';
export const productTag = (slug) => `producto-${slug}`;

const MAX_PRODUCTS = 50;
const SLUG = /^[a-z0-9_-]{1,200}$/i;

/** Pedido del backend → etiquetas a borrar. */
export function tagsFor({ products, catalog, all } = {}) {
  const slugs = [...new Set((Array.isArray(products) ? products : []).filter((s) => typeof s === 'string' && SLUG.test(s)))];
  // Muchos productos juntos: sale más barato borrar todo de una.
  if (all === true || slugs.length > MAX_PRODUCTS) return [TAG_ALL];
  return [...(catalog === true ? [TAG_CATALOG] : []), ...slugs.map(productTag)];
}
