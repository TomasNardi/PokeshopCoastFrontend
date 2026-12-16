import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

vi.mock('next/navigation', () => ({ usePathname: () => '/tienda' }));

import ProductCard from '@/components/product/ProductCard';
import { LivePrices, LivePurchase, LiveStock } from '@/components/product/LiveProduct';
import SiteGate from '@/components/layout/SiteGate';
import { setServicesForTesting } from '@/services/container';

const base = { slug: 'x', name: 'Carta X', price_ars: '1000', final_price: '1000', discount_percent: 0, in_stock: true, stock_quantity: 2, category: { slug: 'singles', name: 'Singles' } };
const services = (byIds, site = { is_active: true }) =>
  setServicesForTesting({ catalog: { getProductsByIds: byIds }, engagement: { getSiteConfig: async () => site } });

afterEach(() => setServicesForTesting(null));

describe('página de la cache + datos en vivo', () => {
  it('card: se vendió → sin stock y sin botón', async () => {
    services(async () => [{ ...base, id: 901, in_stock: false, stock_quantity: 0 }]);
    render(<ProductCard product={{ ...base, id: 901 }} />);
    expect(screen.getByRole('button', { name: /Agregar/ })).toBeInTheDocument();
    expect(await screen.findByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agregar/ })).not.toBeInTheDocument();
  });

  it('ficha: precio, stock y botón se corrigen', async () => {
    services(async () => [{ ...base, id: 902, final_price: '1500', price_ars: '1500', in_stock: false, stock_quantity: 0 }]);
    const product = { ...base, id: 902 };
    render(<><LivePrices product={product} config={null} /><LiveStock product={product} /><LivePurchase product={product} /></>);
    expect(screen.getByText('$1.000')).toBeInTheDocument();
    expect(await screen.findByText('$1.500')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /Sin stock/ })).toBeDisabled());
  });

  it('backend caído: queda lo que vino en la página', async () => {
    const byIds = vi.fn().mockRejectedValue(new Error('caído'));
    services(byIds);
    render(<ProductCard product={{ ...base, id: 903 }} />);
    await waitFor(() => expect(byIds).toHaveBeenCalled());
    expect(screen.getByText('$1.000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Agregar/ })).toBeInTheDocument();
  });

  it('sitio apagado: el mantenimiento tapa la tienda; activo: nada', async () => {
    services(async () => [], { is_active: false, maintenance_title: 'Cerrado hoy' });
    const { unmount } = render(<SiteGate />);
    expect(await screen.findByText('Cerrado hoy')).toBeInTheDocument();
    unmount();
    services(async () => [], { is_active: true });
    const { container } = render(<SiteGate />);
    await new Promise((r) => setTimeout(r, 20));
    expect(container).toBeEmptyDOMElement();
  });
});
