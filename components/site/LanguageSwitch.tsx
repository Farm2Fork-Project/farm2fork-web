"use client";

import Link from "next/link";
import { useEffect, type ComponentProps } from "react";
import { trackLanguageChanged } from "@/lib/analytics/events";
import type { Locale } from "@/lib/seo/locale";

/** The key LanguageProvider reads, so sign-in and the portals open in the same language. */
function rememberLocale(locale: Locale): void {
  try {
    window.localStorage.setItem("app_lang", locale);
  } catch {
    /* Storage blocked: the URL still carries the language on public pages. */
  }
}

/** A link to this page in the other language that also saves the choice. */
export function LanguageSwitchLink({ to, onClick, ...props }: ComponentProps<typeof Link> & { to: Locale }) {
  return (
    <Link
      {...props}
      lang={to}
      hrefLang={to}
      onClick={(event) => {
        rememberLocale(to);
        trackLanguageChanged({ fromLocale: to === "ur" ? "en" : "ur", toLocale: to });
        onClick?.(event);
      }}
    />
  );
}

/**
 * Saves the language of a page reached directly (a shared /ur link). Only Urdu
 * pages use it: English is the default, so merely landing on an English page
 * from a search result must not overwrite a saved choice.
 */
export function RememberLocale({ locale }: { locale: Locale }) {
  useEffect(() => rememberLocale(locale), [locale]);
  return null;
}
