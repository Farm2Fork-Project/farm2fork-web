export const META_PIXEL_ID = "3488415121365470";

/** Off under the same switches as Google Analytics (see resolveGaMeasurementId). */
export function isMetaPixelEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "false") return false;
  if (process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim()) return false;
  return true;
}

/**
 * Meta's base code, unmodified. Do not add a PageView per route change:
 * fbevents.js already sends one when the browser history changes.
 */
export const META_PIXEL_SCRIPT = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js'); fbq('init', '${META_PIXEL_ID}'); fbq('track', 'PageView');`;

export const META_PIXEL_NOSCRIPT_URL = `https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`;
