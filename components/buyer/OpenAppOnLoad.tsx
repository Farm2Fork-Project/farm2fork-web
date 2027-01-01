"use client";

import { useEffect } from "react";

/**
 * Tries the app link once. Browsers may ignore it or ask first without a tap,
 * so the page must keep its visible button.
 */
export function OpenAppOnLoad({ href }: { href: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => window.location.assign(href), 300);
    return () => window.clearTimeout(timer);
  }, [href]);
  return null;
}
