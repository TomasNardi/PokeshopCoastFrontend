'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from '@/components/ui/Link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '@/components/product/ProductCard';
import { PRESENTATION_MODE } from '@/config/presentation';

/**
 * Fila deslizable de productos (grid-slider del tema): 4 cards enteras por vista
 * en PC (mismo tamaño que la grilla del Catálogo), ~1,5 en mobile, flechas para
 * avanzar de a una "página". Las flechas se apagan en los extremos y no se
 * muestran si todo entra en pantalla (antes quedaban ahí sin mover nada).
 */
export default function ProductRail({ id, title, href, products = [], limit = 12 }) {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    // 2px de tolerancia: el snap y el redondeo de subpíxeles nunca dejan el scroll exacto.
    const next = { start: track.scrollLeft <= 2, end: track.scrollLeft >= max - 2 };
    setEdges((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    measure();
    track.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(track);
    return () => {
      track.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [measure, products.length]);

  if (!products.length) return null;
  const scrollable = !(edges.start && edges.end);

  const scroll = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    // Una "página" = las cards visibles: ancho sin el padding lateral + un gap.
    const cs = getComputedStyle(track);
    const page = track.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + (parseFloat(cs.columnGap) || 0);
    track.scrollBy({ left: direction * page, behavior: 'smooth' });
  };

  return (
    <section id={id} className="rail scroll-mt-[var(--header-height)] pb-8 pt-12 md:pt-[50px]">
      <div className="container-site mb-[15px] flex items-end justify-between gap-6">
        <h2 className="section-heading">{title}</h2>
        <div className="flex items-center gap-1">
          {href && !PRESENTATION_MODE && (
            <Link href={href} className="mr-3 hidden text-[12px] font-bold uppercase tracking-[0.1em] text-uns-muted hover:text-black md:inline">
              Ver todo
            </Link>
          )}
          {/* Flechas solo con mouse: en táctil el carrusel se desliza con el dedo. */}
          {scrollable && (
            <div className="rail-arrows items-center gap-1">
              <button
                type="button"
                onClick={() => scroll(-1)}
                disabled={edges.start}
                aria-label="Anterior"
                className="flex h-10 w-10 items-center justify-center transition-opacity hover:bg-uns-stage disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeft size={20} strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => scroll(1)}
                disabled={edges.end}
                aria-label="Siguiente"
                className="flex h-10 w-10 items-center justify-center transition-opacity hover:bg-uns-stage disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight size={20} strokeWidth={2} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div ref={trackRef} className="rail-track hide-scrollbar flex snap-x snap-mandatory gap-[5px] overflow-x-auto scroll-px-[var(--outer)] px-[var(--outer)]">
        {products.slice(0, limit).map((product, index) => (
          // Mobile = unsobremas (.grid--mobile-slider): card de (ancho − margen izq. − 120px), 5px de separación (~1,5 por pantalla).
          // Tablet/PC: mismo ancho que .product-grid, en .rail-item (globals.css).
          <div key={product.id} className="rail-item w-[calc(100%+var(--outer)-120px)] shrink-0 snap-start">
            <ProductCard product={product} priority={index < 4} />
          </div>
        ))}
      </div>
    </section>
  );
}
