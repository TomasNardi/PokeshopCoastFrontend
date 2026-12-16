import NextLink from 'next/link';

/**
 * <Link> de la tienda: igual al de Next, pero SIN descarga automática.
 *
 * Por defecto Next prefetchea cada link que aparece en pantalla. Como las
 * páginas se renderizan en el servidor en cada pedido, una grilla de productos
 * disparaba una función de Vercel por card visible, aunque nadie hiciera click.
 * La descarga anticipada queda solo al pasar el mouse (ver layout/IntentPrefetch).
 */
export default function Link({ prefetch = false, ...props }) {
  return <NextLink prefetch={prefetch} {...props} />;
}
