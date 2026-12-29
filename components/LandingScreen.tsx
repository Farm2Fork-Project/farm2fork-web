"use client";

import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LandingScreenProps } from "./types";
import LandingProducts from "./LandingProducts";
import { trackCtaClick } from "@/lib/analytics/events";
import { LanguageSwitchLink } from "@/components/site/LanguageSwitch";
import { LOCALE_META, localePath } from "@/lib/seo/locale";
import { dictionaries } from "@/lib/dictionaries";
import { UI } from "@/lib/seo/ui";
import { useReveal } from "@/lib/react/use-reveal";
import { BrandMark, BrandWordmark } from "@/components/BrandLogo";
import { IcArrowRight, IcBadgeCheck, IcCrate, IcGlobe, IcMapPin, IcScan, IcSprout, IcTruck, IcUsers } from "@/components/icons";

/** Labels only screen readers hear, which the page dictionaries do not carry. */
const ALT = {
  en: {
    users: "Farm2Fork users",
    journey: "Produce journey",
    hero: "A Pakistani farmer in a white shalwar kameez sits beside crates of tomatoes, cauliflower and okra, with a decorated truck behind him at dawn",
  },
  ur: {
    users: "Farm2Fork کے صارفین",
    journey: "پیداوار کا سفر",
    hero: "سفید شلوار قمیض میں ایک پاکستانی کسان ٹماٹر، پھول گوبھی اور بھنڈی کے کریٹوں کے پاس بیٹھا ہے، پیچھے صبح کے وقت ایک سجا ہوا ٹرک کھڑا ہے",
  },
};

/** Position in a staggered group; read by the reveal transition in motion.css. */
const step = (index: number) => ({ "--i": index }) as CSSProperties;

export default function LandingScreen({ locale = "en", portalHref, initialProducts, seoContent, footerContent }: LandingScreenProps) {
  const router = useRouter();
  const t = (key: string) => dictionaries[locale][key] ?? key;
  const href = (path: string) => localePath(path, locale);
  const other = locale === "en" ? "ur" : "en";
  const alt = ALT[locale];

  const menu = useRef<HTMLDetailsElement>(null);
  const ui = UI[locale];
  const closeMenu = () => { if (menu.current) menu.current.open = false; };
  const rootRef = useReveal<HTMLDivElement>();
  const navLinks = (
    <>
      <Link className="market-nav-item" onClick={closeMenu} href={href("/how-it-works")}>
        {t("landing.nav.howItWorks")}
      </Link>
      <a className="market-nav-item" onClick={closeMenu} href="#people">
        {t("landing.nav.whosItFor")}
      </a>
      <Link className="market-nav-item" onClick={closeMenu} href={href("/traceability")}>
        {t("landing.nav.traceProduce")}
      </Link>
      <Link className="market-nav-item" onClick={closeMenu} href={href("/guides")}>
        {t("landing.nav.guides")}
      </Link>
    </>
  );
  const languageLink = (
    <LanguageSwitchLink
      to={other}
      className="market-language"
      href={localePath("/", other)}
      onClick={closeMenu}
      aria-label={ui.switchAria}
    >
      <IcGlobe size={17} /> {ui.switchLabel}
    </LanguageSwitchLink>
  );

  return (
    <div
      className={locale === "ur" ? "market-landing market-home site-rtl" : "market-landing market-home"}
      lang={LOCALE_META[locale].lang}
      dir={LOCALE_META[locale].dir}
      ref={rootRef}
    >
      <header className="market-header">
        <Link className="market-brand" href={href("/")} aria-label={ui.brandAria}>
          <BrandMark className="market-brand-mark" />
          <span>{t("app.title")}</span>
        </Link>

        <nav className="market-nav" aria-label={ui.mainNav}>
          {navLinks}
        </nav>

        <div className="market-header-actions">
          {languageLink}
          {portalHref ? (
            <Link className="market-primary market-header-cta" href={portalHref} data-analytics-cta="header_open_portal" data-analytics-section="header">
              {t("landing.nav.openPortal")}
            </Link>
          ) : (
            <>
              <Link className="market-signin" href="/login" data-analytics-cta="header_sign_in" data-analytics-section="header">
                {t("landing.nav.signIn")}
              </Link>
              <Link className="market-primary market-header-cta" href="/signup" data-analytics-cta="header_get_started" data-analytics-section="header">
                {t("landing.getStarted")}
              </Link>
            </>
          )}
          <details ref={menu} className="market-menu" onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              closeMenu();
              menu.current.querySelector("summary")?.focus();
            }
          }}>
            <summary>{ui.menu}</summary>
            <nav aria-label={ui.mobileNav}>
              {navLinks}
              {languageLink}
              {portalHref ? (
                <Link href={portalHref}>{t("landing.nav.openPortal")}</Link>
              ) : (
                <>
                  <Link href="/login">{ui.signIn}</Link>
                  <Link href="/signup">{ui.getStarted}</Link>
                </>
              )}
            </nav>
          </details>
        </div>
      </header>

      <main id="home">
        <section className="market-hero">
          <div className="market-hero-copy">
            <h1>
              {t("landing.hero.title1")}
              <br />
              <em>{t("landing.hero.title2")}</em>
            </h1>
            <p>{t("landing.hero.desc")}</p>
            <div className="market-hero-actions">
              <Link
                className="market-primary"
                href={portalHref ?? "/signup"}
                onClick={() =>
                  trackCtaClick({
                    ctaId: portalHref ? "hero_open_portal" : "hero_get_started",
                    destination: portalHref ?? "/signup",
                    section: "hero",
                  })
                }
              >
                {portalHref ? t("landing.nav.openPortal") : t("landing.getStarted")}{" "}
                <IcArrowRight size={18} className="market-arrow" />
              </Link>
              <a
                className="market-text-link"
                href="#how-it-works"
                onClick={() =>
                  trackCtaClick({
                    ctaId: "hero_see_how_it_works",
                    destination: "#how-it-works",
                    section: "hero",
                  })
                }
              >
                {t("landing.hero.seeHowItWorks")}
              </a>
            </div>
            <div className="market-audience-strip" aria-label={alt.users}>
              <span><IcSprout /> {t("landing.hero.farmers")}</span>
              <span><IcCrate /> {t("landing.hero.buyers")}</span>
              <span><IcTruck /> {t("landing.hero.transporters")}</span>
            </div>
          </div>
          <div className="market-hero-image">
            <Image
              src="/landing/farmer-market-hero.webp"
              alt={alt.hero}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1040px) 100vw, 600px"
              className="market-hero-photo"
            />
            <div className="market-photo-caption">
              <IcMapPin size={17} /> {t("landing.hero.badge")}
            </div>
          </div>
        </section>

        <LandingProducts locale={locale} initialProducts={initialProducts} onSignIn={() => router.push("/login")} />

        <section id="how-it-works" className="market-process market-section">
          <div className="market-section-heading" data-reveal>
            <p>{t("landing.process.pretitle")}</p>
            <h2>
              {t("landing.process.title1")} <em>{t("landing.process.title2")}</em>
            </h2>
          </div>
          <div className="market-process-row">
            <article data-reveal style={step(0)}>
              <IcSprout size={28} />
              <h3>{t("landing.process.step1.title")}</h3>
              <p>{t("landing.process.step1.desc")}</p>
            </article>
            <article data-reveal style={step(1)}>
              <IcUsers size={28} />
              <h3>{t("landing.process.step2.title")}</h3>
              <p>{t("landing.process.step2.desc")}</p>
            </article>
            <article data-reveal style={step(2)}>
              <IcTruck size={28} />
              <h3>{t("landing.process.step3.title")}</h3>
              <p>{t("landing.process.step3.desc")}</p>
            </article>
          </div>
        </section>

        <section id="traceability" className="market-trace market-section">
          <div className="market-trace-copy" data-reveal>
            <IcScan className="market-large-icon" size={36} />
            <h2>
              {t("landing.trace.title1")} <em>{t("landing.trace.title2")}</em>
            </h2>
            <p>{t("landing.trace.desc")}</p>
            <Link className="market-text-link" href={href("/traceability")} data-analytics-cta="trace_learn_more" data-analytics-section="traceability">
              {t("landing.trace.btn")}{" "}
              <IcArrowRight size={17} className="market-arrow" />
            </Link>
          </div>
          <ol className="market-route" aria-label={alt.journey}>
            <li data-reveal style={step(0)}>
              <span><IcSprout /></span>
              <div>
                <strong>{t("landing.trace.step1")}</strong>
                <small>{t("landing.trace.step1.sub")}</small>
              </div>
            </li>
            <li data-reveal style={step(1)}>
              <span><IcCrate /></span>
              <div>
                <strong>{t("landing.trace.step2")}</strong>
                <small>{t("landing.trace.step2.sub")}</small>
              </div>
            </li>
            <li data-reveal style={step(2)}>
              <span><IcTruck /></span>
              <div>
                <strong>{t("landing.trace.step3")}</strong>
                <small>{t("landing.trace.step3.sub")}</small>
              </div>
            </li>
            <li data-reveal style={step(3)}>
              <span><IcBadgeCheck /></span>
              <div>
                <strong>{t("landing.trace.step4")}</strong>
                <small>{t("landing.trace.step4.sub")}</small>
              </div>
            </li>
          </ol>
        </section>

        <section id="people" className="market-people market-section">
          <div className="market-section-heading" data-reveal>
            <p>{t("landing.people.pretitle")}</p>
            <h2>
              {t("landing.people.title1")} <em>{t("landing.people.title2")}</em>
            </h2>
          </div>
          <div className="market-people-list">
            <article data-reveal style={step(0)}>
              <IcSprout />
              <h3><Link href={href("/for-farmers")} data-analytics-cta="audience_farmers" data-analytics-section="people">{t("landing.people.farmers.title")}</Link></h3>
              <p>{t("landing.people.farmers.desc")}</p>
            </article>
            <article data-reveal style={step(1)}>
              <IcCrate />
              <h3><Link href={href("/for-buyers")} data-analytics-cta="audience_buyers" data-analytics-section="people">{t("landing.people.buyers.title")}</Link></h3>
              <p>{t("landing.people.buyers.desc")}</p>
            </article>
            <article data-reveal style={step(2)}>
              <IcTruck />
              <h3><Link href={href("/for-transporters")} data-analytics-cta="audience_transporters" data-analytics-section="people">{t("landing.people.transporters.title")}</Link></h3>
              <p>{t("landing.people.transporters.desc")}</p>
            </article>
          </div>
        </section>

        {seoContent}

        <section className="market-final-cta">
          <div data-reveal>
            <h2>{t("landing.cta.titleNew")}</h2>
            <p>{t("landing.cta.desc")}</p>
          </div>
          <Link className="market-primary market-primary-light" href={portalHref ?? "/signup"} data-analytics-cta={portalHref ? "footer_open_portal" : "footer_get_started"} data-analytics-section="final_cta">
            {t("landing.cta.btn")}{" "}
            <IcArrowRight size={18} className="market-arrow" />
          </Link>
        </section>
      </main>

      {footerContent ?? (
        <footer className="market-footer">
          <div className="market-brand">
            <BrandWordmark alt={t("app.title")} />
          </div>
          <p>{t("landing.footer.desc")}</p>
          <span>{t("landing.footer.fyp")}</span>
        </footer>
      )}
    </div>
  );
}
