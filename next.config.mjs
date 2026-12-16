/**
 * Hosts de donde salen las imágenes de producto: el backend (en local sirve
 * /media/ desde disco) y el dominio público del bucket de R2 en producción
 * (NEXT_PUBLIC_MEDIA_URL, ej: https://media.pokeshopcoast.com).
 */
function imageHost(url, pathname) {
  try {
    const { protocol, hostname, port } = new URL(url);
    return { protocol: protocol.replace(':', ''), hostname, port, pathname };
  } catch {
    return null;
  }
}

const backendOrigin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace(/\/api\/v1\/?$/, '');
const mediaHosts = [imageHost(backendOrigin, '/media/**'), imageHost(process.env.NEXT_PUBLIC_MEDIA_URL, '/**')].filter(Boolean);

/**
 * Cache de las páginas públicas en la CDN de Vercel (los navegadores no la ven).
 *
 * Sin esto cada visita arma la página de cero en una función. Son iguales para
 * todos: el carrito, la sesión y las facetas se piden desde el navegador, y el
 * stock y el precio se vuelven a validar en vivo en el carrito y el checkout.
 *
 * `fresh`: segundos sin gastar una función. `stale`: después de eso, se sirve la
 * guardada una vez más mientras se arma la nueva. Un cambio en el admin (precio,
 * mantenimiento, banners) puede tardar fresh + stale en verse; un deploy limpia todo.
 * Cuenta, carrito, checkout y links de mails NO van acá: nunca se cachean.
 */
const CDN_CACHE = [
  { source: '/', fresh: 120, stale: 180 },
  { source: '/tienda', fresh: 120, stale: 180 },
  { source: '/outlet', fresh: 120, stale: 180 },
  { source: '/tienda/:slug', fresh: 300, stale: 300 },
  ...['/privacidad', '/terminos', '/envios', '/cambios-y-devoluciones'].map((source) => ({ source, fresh: 300, stale: 300 })),
];

const cdnCacheHeaders = CDN_CACHE.map(({ source, fresh, stale }) => ({
  source,
  // Vista previa del dueño (cookie de siteStatus.js): su versión nunca se guarda para el público.
  missing: [{ type: 'cookie', key: 'psc_preview' }],
  headers: [{ key: 'Vercel-CDN-Cache-Control', value: `s-maxage=${fresh}, stale-while-revalidate=${stale}` }],
}));

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Lista blanca explícita (mismo criterio que Crack): con `hostname: '**'`
    // /_next/image queda como proxy abierto y cualquiera quema la cuota.
    remotePatterns: [
      // Catálogo y fotos de producto: backend (local) y bucket público de R2.
      ...mediaHosts,
      // Imágenes de producto subidas desde el admin (mismo servicio de carga que Crack/Delta).
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      // Imágenes de los mocks de cartas. Se puede borrar cuando se conecte el backend.
      { protocol: 'https', hostname: 'images.pokemontcg.io' },
    ],
    formats: ['image/webp'],
    minimumCacheTTL: 31536000,
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      ...cdnCacheHeaders,
    ];
  },

  async redirects() {
    const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1').replace('/api/v1', '');
    return [
      { source: '/admin', destination: `${backendUrl}/admin/`, permanent: false },
    ];
  },
};

export default nextConfig;
