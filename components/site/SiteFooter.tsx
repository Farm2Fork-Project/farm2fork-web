import Link from "next/link";
import { BrandWordmark } from "@/components/BrandLogo";
import { type Locale, localePath } from "@/lib/seo/locale";
import { guidePagesFor, pagesInGroup } from "@/lib/seo/pages";
import { UI } from "@/lib/seo/ui";
import { LanguageSwitchLink } from "./LanguageSwitch";
import { SocialLinks } from "./SocialLinks";

type Props = {
  className?: string;
  locale?: Locale;
  /** Registry path of the current page, used for the language switch link. */
  path?: string;
};

/** Server-rendered footer so every public page links to every key page. */
export function SiteFooter({ className = "", locale = "en", path = "/" }: Props) {
  const ui = UI[locale];
  const other: Locale = locale === "en" ? "ur" : "en";
  const columns = [
    { title: ui.footer.product, links: pagesInGroup("product", locale) },
    { title: ui.footer.learn, links: [...pagesInGroup("learn", locale), ...guidePagesFor(locale).slice(0, 3)] },
    { title: ui.footer.company, links: [...pagesInGroup("company", locale), ...pagesInGroup("legal", locale)] },
  ];

  return (
    <footer className={`site-footer ${className}`.trim()}>
      <div className="site-footer-inner">
        <div className="site-footer-about">
          <Link className="site-brand" href={localePath("/", locale)} aria-label={ui.brandAria}>
            <BrandWordmark width={188} alt="" />
          </Link>
          <p>{ui.footer.about}</p>
          <p className="site-footer-note">{ui.footer.note}</p>
          <SocialLinks
            className="site-footer-social"
            ariaLabel={ui.footer.follow}
            analyticsPrefix="footer_social"
            analyticsSection="site_footer"
          />
          <p className="site-footer-lang">
            <LanguageSwitchLink to={other} href={localePath(path, other)} aria-label={ui.switchAria}>
              {ui.switchLabel}
            </LanguageSwitchLink>
          </p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map((page) => (
                <li key={page.path}>
                  <Link href={localePath(page.path, locale)}>{page.navLabel}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="site-footer-legal">{ui.footer.legal(new Date().getUTCFullYear())}</p>
    </footer>
  );
}
