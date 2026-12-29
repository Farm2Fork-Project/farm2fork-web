import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SOCIAL_PROFILES } from "@/lib/seo/site";

afterEach(cleanup);

describe("SiteFooter social links", () => {
  test.each(["en", "ur"] as const)("renders official social links with SEO and analytics attributes (%s)", (locale) => {
    render(<SiteFooter locale={locale} />);

    for (const profile of SOCIAL_PROFILES) {
      const link = screen.getByRole("link", { name: profile.label });
      expect(link).toHaveAttribute("href", profile.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer me");
      expect(link).toHaveAttribute("lang", "en");
      expect(link).toHaveAttribute("data-analytics-cta", `footer_social_${profile.platform}`);
      expect(link).toHaveAttribute("data-analytics-section", "site_footer");
    }
  });
});
