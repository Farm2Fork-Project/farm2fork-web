"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { LuLeaf, LuScanLine } from "react-icons/lu";
import { trackCtaClick } from "@/lib/analytics/events";
import { ApiClient } from "@/lib/api/client.ts";
import type { BuyerProduct } from "@/lib/api/contracts.ts";
import { BuyerRepository } from "@/lib/buyer/buyer-repository.ts";
import { dictionaries } from "@/lib/dictionaries";
import { formatPkr } from "@/lib/format";
import { productPath } from "@/lib/products/slug.ts";
import { localePath } from "@/lib/seo/locale";

const PREVIEW_SIZE = 4;

type PreviewState =
  | { kind: "loading" }
  | { kind: "hidden" }
  | { kind: "loaded"; products: BuyerProduct[] };

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}

/**
 * Live listings on the public landing page, now that browsing needs no
 * account. Buying still requires sign-in; tracing a product's origin does
 * not. If the API is unreachable or there are no listings, the section
 * disappears rather than advertising an error or empty shelf to a visitor.
 */
export default function LandingProducts({
  onSignIn,
  locale = "en",
  initialProducts,
}: {
  onSignIn: () => void;
  locale?: "en" | "ur";
  initialProducts?: BuyerProduct[];
}) {
  const t = (key: string) => dictionaries[locale][key] ?? key;
  const repository = useMemo(
    () => new BuyerRepository({ client: new ApiClient() }),
    [],
  );
  const [state, setState] = useState<PreviewState>(() =>
    initialProducts && initialProducts.length > 0
      ? { kind: "loaded", products: initialProducts.slice(0, PREVIEW_SIZE) }
      : { kind: "loading" },
  );

  useEffect(() => {
    if (initialProducts && initialProducts.length > 0) return;
    let cancelled = false;
    repository
      .listProducts({ limit: PREVIEW_SIZE * 2, sortBy: "createdAt", sortOrder: "desc" })
      .then((page) => {
        const products = page.data
          .filter((product) => product.status === "active" && product.quantity > 0)
          .slice(0, PREVIEW_SIZE);
        if (!cancelled) {
          setState(products.length > 0 ? { kind: "loaded", products } : { kind: "hidden" });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ kind: "hidden" });
      });
    return () => {
      cancelled = true;
    };
  }, [repository, initialProducts]);

  if (state.kind === "hidden") return null;

  return (
    <section id="fresh" className="market-fresh market-section" aria-busy={state.kind === "loading"}>
      <div className="market-section-heading" data-reveal>
        <p>{t("landing.fresh.pretitle")}</p>
        <h2>
          {t("landing.fresh.title1")} <em>{t("landing.fresh.title2")}</em>
        </h2>
      </div>

      <div className="mp-product-grid">
        {state.kind === "loading"
          ? Array.from({ length: PREVIEW_SIZE }, (_, index) => (
              <div key={index} className="mp-card market-fresh-skeleton" aria-hidden="true" />
            ))
          : state.products.map((product, index) => (
              <article
                className="mp-card market-fresh-card"
                key={product.id}
                data-reveal
                style={{ "--i": index } as CSSProperties}
              >
                <Link href={productPath(product)} className="mp-card-img">
                  {product.images[0] ? (
                    // Listing images are arbitrary external URLs.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.images[0]} alt={product.name} className="market-fresh-img" />
                  ) : (
                    <span className="mp-photo-placeholder">
                      <LuLeaf className="leaf" size={36} aria-hidden="true" />
                      {locale === "ur" ? "پیداوار کی تصویر دستیاب نہیں" : "Produce photo unavailable"}
                    </span>
                  )}
                  {product.qualityGrade ? (
                    <span className="mp-card-grade">
                      {fill(t("trace.gradeValue"), { grade: product.qualityGrade })}
                    </span>
                  ) : null}
                </Link>
                <div className="mp-card-body">
                  <h3 className="mp-card-name">
                    <Link href={productPath(product)}>{product.name}</Link>
                  </h3>
                  {product.farmer ? (
                    <div className="mp-card-farm">
                      {[
                        product.farmer.farmName,
                        [product.farmer.city, product.farmer.province].filter(Boolean).join(", "),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  ) : null}
                  <div className="mp-card-price">
                    {formatPkr(product.price)} / {product.unit}
                  </div>
                  <div className="market-fresh-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        trackCtaClick({
                          ctaId: "landing_product_sign_in_to_buy",
                          destination: "/login",
                          section: "fresh_preview",
                        });
                        onSignIn();
                      }}
                    >
                      {t("landing.fresh.signInToBuy")}
                    </button>
                    <Link
                      href={`/trace/${product.id}`}
                      className="btn btn-outline"
                      data-analytics-cta="landing_product_trace"
                      data-analytics-section="fresh_preview"
                    >
                      <LuScanLine size={15} aria-hidden="true" /> {t("landing.fresh.trace")}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
      </div>
      <p className="site-home-more">
        <Link href={localePath("/marketplace", locale)}>
          {locale === "ur" ? "تمام پیداوار دیکھیں" : "Browse all produce"}
        </Link>
      </p>
    </section>
  );
}
