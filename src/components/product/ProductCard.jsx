'use client';
import Link from '@/components/ui/Link';
import { useLiveProduct } from '@/hooks/useLiveProduct';
import { productView } from '@/domain/product';
import { formatPrice } from '@/domain/money';
import ProductStage from './ProductStage';
import AddToCartButton from './AddToCartButton';
import { CertBadge, ConditionBadge, HolofoilTag, LanguageFlag, OutletBadge, SaleBadge, SoldOutBadge, TraitBadges } from './ProductBadges';
import { PRESENTATION_MODE } from '@/config/presentation';

/** En modo presentación la card se ve y anima igual, pero no es un link. */
function CardLink({ href, children, ...rest }) {
  if (PRESENTATION_MODE) return <div {...rest}>{children}</div>;
  return <Link href={href} {...rest}>{children}</Link>;
}

/**
 * Card de producto: escenario crema 5:6 con la carta y tilt holo en hover,
 * título en mayúsculas, categoría gris y precio; rebajado en rojo con el
 * precio anterior tachado. Precio y stock se actualizan en vivo (useLiveProduct).
 */
export default function ProductCard({ product: initial, priority = false }) {
  const product = useLiveProduct(initial);
  const view = productView(product);
  // Reverse, 1st Edition, firmada… van como insignias sobre la foto; el subtítulo queda para set y número.
  const subtitle = view.subtitle || '';

  return (
    <article className="product-item group">
      <div className="product-item__media">
        <CardLink href={view.href} className="block" aria-label={view.name}>
          <ProductStage src={view.imageUrl} alt={view.name} effect={view.isCard ? 'lift' : 'zoom'} priority={priority}>
            <div className="product-item__badges product-item__badges--left">
              <OutletBadge show={view.isOutlet} />
              <SaleBadge show={view.hasDiscount && view.isAvailable && !view.isOutlet} />
              <SoldOutBadge show={!view.isAvailable} />
            </div>
            <div className="product-item__badges product-item__badges--right">
              {view.certLabel ? <CertBadge label={view.certLabel} /> : <ConditionBadge condition={view.condition} />}
              <HolofoilTag show={view.isHolofoil} />
            </div>
            {(view.language || view.traitBadges.length > 0) && (
              <span className="product-item__lang">
                <LanguageFlag language={view.language} />
                <TraitBadges badges={view.traitBadges} />
              </span>
            )}
          </ProductStage>
        </CardLink>

        {/* Quick add (fuera del <Link>: un botón dentro de un <a> es HTML inválido).
            También en modo presentación: se puede armar el carrito, lo que se
            bloquea es ir al checkout (PresentationGuard). */}
        {view.isAvailable && (
          <div className="product-item__quick">
            <AddToCartButton product={product} variant="icon" />
          </div>
        )}
      </div>

      <CardLink href={view.href} className="product-item__info">
        <h3 className="product-item__title" title={view.name}>{view.title}</h3>
        <p className="product-item__category" title={subtitle}>{subtitle || ' '}</p>
        <p className={`product-item__price ${view.hasDiscount ? 'is-sale' : ''}`}>
          <span className="new-price">{formatPrice(view.price)}</span>
          {view.compareAtPrice && <span className="old-price">{formatPrice(view.compareAtPrice)}</span>}
        </p>
      </CardLink>
    </article>
  );
}
