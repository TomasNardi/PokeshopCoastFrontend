import Script from 'next/script';
import { GOOGLE_ADS_ID } from '@/config/seo';

/**
 * Google tag (gtag.js) tal cual lo da Google Ads, cargado con next/script
 * después de que la página es interactiva (no frena la carga). El aviso de
 * cookies (CookieBanner) ya llama a `gtag('consent', 'update', …)` al aceptar.
 */
export default function GoogleTag() {
  if (!GOOGLE_ADS_ID) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`} strategy="afterInteractive" />
      <Script id="google-tag" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', '${GOOGLE_ADS_ID}');`}
      </Script>
    </>
  );
}
