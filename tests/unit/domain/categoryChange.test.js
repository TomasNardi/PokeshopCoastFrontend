import { describe, expect, it } from 'vitest';
import { categoryChangeParams, emptyResultLinks, normalizeFilters } from '@/domain/catalog';

const qs = (s) => new URLSearchParams(s);

describe('cambiar de categoría desde los chips', () => {
  it('no arrastra la búsqueda del menú de accesorios (Carpetas → Slabs)', () => {
    expect(categoryChangeParams(qs('category=accesorios&search=carpeta'), 'slabs').toString()).toBe('category=slabs');
    expect(categoryChangeParams(qs('category=accesorios&search=carpeta'), 'singles').toString()).toBe('category=singles');
  });

  it('limpia filtros propios de la categoría anterior y la página', () => {
    const next = categoryChangeParams(qs('category=singles&set=base-set&rarity=Holo&condition=NM&language=ja&page=3'), 'accesorios');
    expect(next.toString()).toBe('category=accesorios');
  });

  it('mantiene orden, oferta y stock', () => {
    const next = categoryChangeParams(qs('search=toploader&ordering=-created_at&in_stock=true&has_discount=true'), 'slabs');
    expect(Object.fromEntries(next)).toEqual({ ordering: '-created_at', in_stock: 'true', has_discount: 'true', category: 'slabs' });
  });

  it('tocar la categoría elegida la saca (y también su búsqueda)', () => {
    expect(categoryChangeParams(qs('category=accesorios&search=carpeta'), 'accesorios').toString()).toBe('');
  });
});

describe('estado vacío de la tienda', () => {
  it('búsqueda dentro de una categoría: ofrece la categoría entera y el catálogo', () => {
    expect(emptyResultLinks({ category: 'accesorios', search: 'carpeta', page: 1 })).toEqual([
      { label: 'Ver todo Accesorios', href: '/tienda?category=accesorios' },
      { label: 'Buscar “carpeta” en todo el catálogo', href: '/tienda?search=carpeta' },
    ]);
  });

  it('búsqueda sola sin resultados: vuelve al catálogo', () => {
    expect(emptyResultLinks({ search: 'zzz', page: 1 })).toEqual([{ label: 'Ver todo el catálogo', href: '/tienda' }]);
  });

  it('el tipo de sellado no se arrastra a otra categoría', () => {
    const next = categoryChangeParams(new URLSearchParams('category=sellados&sealed_type=etb,upc'), 'singles');
    expect(next.toString()).toBe('category=singles');
  });

  it('sealed_type viaja al backend como filtro', () => {
    expect(normalizeFilters({ category: 'sellados', sealed_type: 'booster_box' })).toMatchObject({ sealed_type: 'booster_box' });
  });

  it('el catálogo sin filtros no ofrece nada', () => {
    expect(emptyResultLinks({ page: 1 })).toEqual([]);
  });
});
