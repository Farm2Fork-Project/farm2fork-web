"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { trackLanguageChanged } from "@/lib/analytics/events";
import { setAnalyticsLocale } from "@/lib/analytics/ga";
import { dictionaries } from "../lib/dictionaries";

export type Language = "en" | "ur";
export type FontSize = "small" | "medium" | "large";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

/**
 * `eager` renders children before the saved language has been read, which is
 * what lets public pages ship real HTML to crawlers instead of an empty shell.
 * Returning visitors who chose Urdu briefly see English before it switches.
 *
 * `locale` is set by pages whose URL names the language (`/ur`): it wins over
 * the saved preference and becomes it, so sign-in and the portals follow.
 */
export function LanguageProvider({ children, eager = false, locale }: { children: React.ReactNode; eager?: boolean; locale?: Language }) {
  const [language, setLanguageState] = useState<Language>(locale ?? "en");
  const [fontSize, setFontSize] = useState<FontSize>("medium");
  const [isLoaded, setIsLoaded] = useState(false);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState((prev) => {
      if (prev !== next) {
        trackLanguageChanged({ fromLocale: prev, toLocale: next });
        setAnalyticsLocale(next);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const savedLang = locale ?? localStorage.getItem("app_lang");
    if (savedLang === "ur" || savedLang === "en") {
      // Restore the persisted browser preference after server hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLanguageState(savedLang);
      setAnalyticsLocale(savedLang);
    }
    const savedFont = localStorage.getItem("app_font_size") as FontSize;
    if (savedFont === "small" || savedFont === "medium" || savedFont === "large") {
      setFontSize(savedFont);
    }
    setIsLoaded(true);
  }, [locale]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("app_lang", language);
    }
  }, [language, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("app_font_size", fontSize);
      let scale = "1";
      if (fontSize === "small") scale = "0.9";
      if (fontSize === "large") scale = "1.15";
      document.documentElement.style.setProperty("--font-scale", scale);
    }
  }, [fontSize, isLoaded]);

  const t = (key: string) => {
    const dictionary = dictionaries[language];
    return dictionary[key] || key;
  };

  if (!isLoaded && !eager) {
    return <div style={{ minHeight: "100vh", background: "var(--bg-light)" }} />;
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, fontSize, setFontSize, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
