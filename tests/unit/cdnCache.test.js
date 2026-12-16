import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.mjs';
import { PREVIEW_COOKIE } from '@/services/site/siteStatus';

const KEY = 'Vercel-CDN-Cache-Control';
const cached = async () => (await nextConfig.headers()).filter((rule) => rule.headers.some((h) => h.key === KEY));

describe('cache de la CDN', () => {
  it('cachea el catálogo y las fichas', async () => {
    const sources = (await cached()).map((rule) => rule.source);
    expect(sources).toEqual(expect.arrayContaining(['/', '/tienda', '/tienda/:slug']));
  });

  it('nunca cachea páginas por usuario ni usa comodines', async () => {
    for (const { source } of await cached()) {
      expect(source).not.toMatch(/cuenta|carrito|checkout|desuscribirse|vista-previa|acceso|\*/);
    }
  });

  it('no guarda la versión de la vista previa', async () => {
    for (const rule of await cached()) expect(rule.missing).toEqual([{ type: 'cookie', key: PREVIEW_COOKIE }]);
  });
});
