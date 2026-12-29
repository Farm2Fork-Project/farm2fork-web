"use client";

import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import LandingScreen from "@/components/LandingScreen";
import { LanguageProvider } from "@/components/LanguageContext";
import { BuyerApp } from "@/components/buyer/BuyerApp";
import { buyerTabHref, parseBuyerTab } from "@/components/buyer/BuyerTopbar";
import { BrandWordmark } from "@/components/BrandLogo";
import { ApiClient } from "@/lib/api/client.ts";
import { ApiError, type ApiAuthUser, type BuyerProduct } from "@/lib/api/contracts.ts";
import { BuyerRepository } from "@/lib/buyer/buyer-repository.ts";
import { portalPathForRole } from "@/lib/auth/role-routes.ts";
import { type BuyerSession } from "@/lib/auth/web-session.ts";
import {
  forgetBuyerSession,
  rememberBuyerSession,
} from "@/lib/auth/session-hint.ts";
import { useSignOut } from "@/lib/auth/use-sign-out.ts";

type HomeSlots = { locale?: "ur"; initialProducts?: BuyerProduct[]; seoContent?: ReactNode; footerContent?: ReactNode };

function HomeContent({ locale, initialProducts, seoContent, footerContent }: HomeSlots) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const signOut = useSignOut();
  const repository = useMemo(
    () => new BuyerRepository({ client: new ApiClient() }),
    [],
  );
  const [session, setSession] = useState<BuyerSession | null>(null);
  const [portalHref, setPortalHref] = useState<string | undefined>();

  // Signing in is a page of its own (/login), so "/" only has to notice who
  // is already signed in: buyers get the marketplace, other roles a way back
  // to their own portal.
  useEffect(() => {
    let active = true;
    new ApiClient()
      .request<ApiAuthUser>("/auth/me")
      .then((user) => {
        if (!active) return;
        if (user.role === "buyer") {
          rememberBuyerSession();
          setSession({ user: user as BuyerSession["user"] });
        } else {
          forgetBuyerSession();
          setPortalHref(portalPathForRole(user.role));
        }
      })
      .catch((error: unknown) => {
        // Signed out: drop the hint for good. Anything else (offline, server
        // error) only lifts the splash for this view so the landing page shows.
        if (active)
          forgetBuyerSession({
            keepStored: !(error instanceof ApiError && error.status === 401),
          });
      });
    return () => {
      active = false;
    };
  }, []);

  // The signed-in app lives at "/" only; it takes its language from the choice
  // the provider saved on the way through.
  const leaveForApp = Boolean(session && locale);
  useEffect(() => {
    if (leaveForApp) router.replace("/");
  }, [leaveForApp, router]);

  if (session && !locale) {
    const paymentReturn = searchParams.get("payment_return");
    return (
      <BuyerApp
        tab={
          parseBuyerTab(searchParams.get("tab")) ??
          (paymentReturn ? "orders" : "marketplace")
        }
        onTabChange={(next) =>
          router.push(buyerTabHref(next), { scroll: false })
        }
        onLogout={signOut}
        repository={repository}
        session={session}
        paymentReturn={
          paymentReturn === "complete" || paymentReturn === "cancel"
            ? paymentReturn
            : undefined
        }
      />
    );
  }

  return (
    <>
      <LandingScreen
        locale={locale}
        portalHref={portalHref}
        initialProducts={initialProducts}
        seoContent={seoContent}
        footerContent={footerContent}
      />
      <SessionSplash />
    </>
  );
}

/** Shown instead of the landing page (see session-hint.ts) while a returning buyer's session is checked. */
function SessionSplash() {
  return (
    <div
      className="session-splash"
      role="status"
      aria-label="Opening Farm2Fork"
    >
      <BrandWordmark width={195} />
      <div className="app-spinner" aria-hidden="true" />
    </div>
  );
}

/**
 * The landing page is the public front door, so it is server-rendered: the
 * Suspense fallback is the real landing screen (not a spinner) and the
 * language provider renders eagerly, so crawlers and no-JS visitors get the
 * full page. Buyers who are already signed in swap to the marketplace once the
 * session check finishes.
 */
export default function HomeClient({ locale, initialProducts, seoContent, footerContent }: HomeSlots) {
  return (
    <LanguageProvider eager locale={locale}>
      <Suspense
        fallback={
          <>
            <LandingScreen
              locale={locale}
              initialProducts={initialProducts}
              seoContent={seoContent}
              footerContent={footerContent}
            />
            <SessionSplash />
          </>
        }
      >
        <HomeContent locale={locale} initialProducts={initialProducts} seoContent={seoContent} footerContent={footerContent} />
      </Suspense>
    </LanguageProvider>
  );
}
