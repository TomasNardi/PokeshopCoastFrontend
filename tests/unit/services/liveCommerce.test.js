import { describe, expect, it, vi } from 'vitest';
import { createLiveCommerce } from '@/services/catalog/liveCommerce';

const product = (id, extra = {}) => ({ id, name: `P${id}`, price_ars: '10', final_price: '10', in_stock: true, stock_quantity: 1, ...extra });

describe('liveCommerce', () => {
  it('junta los pedidos y solo trae precio y stock', async () => {
    const fetchByIds = vi.fn(async (ids) => ids.map((id) => product(id)));
    const load = createLiveCommerce(fetchByIds, { waitMs: 0 });
    const [a] = await Promise.all([load(1), load(2), load(1)]);
    expect(fetchByIds).toHaveBeenCalledTimes(1);
    expect(fetchByIds).toHaveBeenCalledWith([1, 2]);
    expect(a).toEqual({ price_ars: '10', final_price: '10', in_stock: true, stock_quantity: 1 });
  });

  it('lo que el backend ya no devuelve queda sin stock', async () => {
    const load = createLiveCommerce(async () => [], { waitMs: 0 });
    expect(await load(9)).toEqual({ in_stock: false, stock_quantity: 0 });
  });

  it('parte en tandas y `force` vuelve a pedir', async () => {
    const fetchByIds = vi.fn(async (ids) => ids.map((id) => product(id)));
    const load = createLiveCommerce(fetchByIds, { waitMs: 0 });
    await Promise.all(Array.from({ length: 13 }, (_, i) => load(i + 1)));
    expect(fetchByIds).toHaveBeenCalledTimes(2);
    await load(1);
    expect(fetchByIds).toHaveBeenCalledTimes(2);
    await load(1, { force: true });
    expect(fetchByIds).toHaveBeenCalledTimes(3);
  });

  it('si falla no queda trabado: el próximo intento vuelve a pedir', async () => {
    const fetchByIds = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce([product(1)]);
    const load = createLiveCommerce(fetchByIds, { waitMs: 0 });
    await expect(load(1)).rejects.toThrow('x');
    expect((await load(1)).stock_quantity).toBe(1);
  });
});
