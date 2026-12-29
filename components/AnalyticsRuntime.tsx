"use client";

import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { webSession } from "@/lib/auth/web-session";
import {
  identifyUser,
  resolveGaMeasurementId,
  trackEvent,
  trackPageView,
} from "@/lib/analytics/ga";
import { trackCtaClick } from "@/lib/analytics/events";
import { captureUtmFromLocation } from "@/lib/analytics/utm";

function AnalyticsTracker() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : "";
  const lastTrackedRef = useRef<string>("");
  const session = useSyncExternalStore(
    webSession.subscribe,
    webSession.read,
    () => null,
  );

  useEffect(() => {
    identifyUser(
      session ? { id: session.user.id, role: session.user.role } : null,
    );
  }, [session]);

  useEffect(() => {
    const key = `${pathname}${search}`;
    if (lastTrackedRef.current === key) return;
    lastTrackedRef.current = key;

    const utm = captureUtmFromLocation(
      { pathname, search },
      typeof document !== "undefined" ? document.referrer : undefined,
    );
    if (utm.captured && utm.attribution) {
      trackEvent(
        "utm_landing",
        {
          is_first_touch: utm.isFirstTouch,
          landing_path: utm.attribution.landing_path,
        },
        { includeUtm: true, pathname },
      );
    }

    trackPageView(pathname, search);
  }, [pathname, search]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const el = target.closest("[data-analytics-cta]");
      if (!el) return;
      const ctaId = el.getAttribute("data-analytics-cta");
      if (!ctaId) return;
      const section = el.getAttribute("data-analytics-section") ?? undefined;
      const destination =
        el.getAttribute("href") ??
        el.getAttribute("data-analytics-dest") ??
        undefined;
      trackCtaClick({ ctaId, destination, section });
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}

export default function AnalyticsRuntime() {
  const gaId = resolveGaMeasurementId();
  if (!gaId) return null;

  const initScript = `
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(gaId)}, {
  send_page_view: false,
  debug_mode: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
});
`.trim();

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
        strategy="afterInteractive"
      />
      <Script id="f2f-ga4-init" strategy="afterInteractive">
        {initScript}
      </Script>
      <Suspense fallback={null}>
        <AnalyticsTracker />
      </Suspense>
    </>
  );
}
