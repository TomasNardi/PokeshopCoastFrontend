import { describe, expect, it } from 'vitest';
import { productKind, productView } from '@/domain/product';

describe('lote / master set', () => {
  const lot = {
    id: 9, slug: 'master-set-151', name: 'Master Set 151', category: { slug: 'lotes', name: 'Lotes' },
    price_ars: '450000', final_price: '450000', in_stock: true, stock_quantity: 1,
    lot_cards: [
      { name: 'Bulbasaur', number: '001/165', condition: 'NM', condition_name: 'Near Mint', language: 'en', finish: 'Reverse Holofoil', quantity: 1 },
      { name: 'Charizard ex', number: '199/165', condition: 'LP', condition_name: 'Lightly Played', language: 'ja', finish: 'Holofoil', quantity: 2, notes: 'esquina' },
    ],
  };

  it('es su propio tipo de producto', () => {
    expect(productKind(lot)).toBe('lot');
  });

  it('trae cada carta con su estado, idioma y detalle', () => {
    const view = productView(lot);
    expect(view.lotCards).toHaveLength(2);
    expect(view.lotCards[0]).toMatchObject({ name: 'Bulbasaur', conditionAbbr: 'NM', finish: 'Reverse Holo', quantity: 1 });
    expect(view.lotCards[0].condition.label).toBe('Near Mint');
    expect(view.lotCards[1].language.label).toBe('Japonés');
    expect(view.lotCards[1].finish).toBe('');  // el holo común no se destaca
  });

  it('un producto común no tiene cartas de lote', () => {
    expect(productView({ id: 1, slug: 'x', name: 'x', category: { slug: 'singles' } }).lotCards).toEqual([]);
  });
});
