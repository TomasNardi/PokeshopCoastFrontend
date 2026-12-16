'use client';
import { productView } from '@/domain/product';
import { useLiveProduct } from '@/hooks/useLiveProduct';
import PaymentPrices from './PaymentPrices';
import ProductPurchase from './ProductPurchase';
import StickyBuyBar from './StickyBuyBar';
import { DiscountBadge, StockStatus } from './ProductBadges';

/**
 * Las partes de la ficha que dependen del precio y el stock. La página puede
 * venir de la cache: estas se corrigen solas con el dato del backend.
 */
export function LiveDiscountBadge({ product }) {
  return <DiscountBadge percent={productView(useLiveProduct(product)).discountPercent} />;
}

export function LivePrices({ product, config }) {
  const view = productView(useLiveProduct(product));
  return (
    <PaymentPrices
      price={view.price}
      compareAtPrice={view.compareAtPrice}
      hasDiscount={view.hasDiscount}
      inStock={view.stockStatus !== 'out'}
      config={config}
    />
  );
}

export function LiveStock({ product }) {
  const view = productView(useLiveProduct(product));
  return <StockStatus status={view.stockStatus} quantity={view.maxQuantity} />;
}

export function LivePurchase({ product }) {
  return <ProductPurchase product={useLiveProduct(product)} />;
}

export function LiveStickyBuyBar({ product }) {
  const live = useLiveProduct(product);
  return <StickyBuyBar product={live} price={productView(live).price} />;
}
