import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const purge = vi.hoisted(() => vi.fn());
vi.mock('@vercel/functions', () => ({ dangerouslyDeleteByTag: purge }));

import { POST } from '@/app/api/revalidar/route';

const call = (body, key = 'clave') =>
  POST(new Request('http://x/api/revalidar', { method: 'POST', headers: key ? { 'x-internal-key': key } : {}, body: JSON.stringify(body) }));

describe('POST /api/revalidar', () => {
  beforeEach(() => { purge.mockReset().mockResolvedValue(undefined); vi.stubEnv('INTERNAL_API_KEY', 'clave'); });
  afterEach(() => vi.unstubAllEnvs());

  it('sin clave, con otra o sin configurar → 401 y no borra nada', async () => {
    expect((await call({ all: true }, null)).status).toBe(401);
    expect((await call({ all: true }, 'otra')).status).toBe(401);
    vi.stubEnv('INTERNAL_API_KEY', '');
    expect((await call({ all: true }, 'clave')).status).toBe(401);
    expect(purge).not.toHaveBeenCalled();
  });

  it('producto + catálogo', async () => {
    expect((await call({ products: ['pikachu', 'pikachu', 'x,publico', 3], catalog: true })).status).toBe(200);
    expect(purge).toHaveBeenCalledWith(['catalogo', 'producto-pikachu']);
  });

  it('carga masiva → un solo borrado', async () => {
    await call({ products: Array.from({ length: 300 }, (_, i) => `p-${i}`) });
    expect(purge).toHaveBeenCalledTimes(1);
    expect(purge).toHaveBeenCalledWith(['publico']);
  });

  it('pedido vacío → 400; si Vercel falla → 502', async () => {
    expect((await call({})).status).toBe(400);
    purge.mockRejectedValue(new Error('429'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await call({ all: true })).status).toBe(502);
  });
});
