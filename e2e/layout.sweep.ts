// Phase 3: every page at three screen sizes, in both languages, at the normal
// and large text settings. Findings are written to the QA layout folder.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test, expect, seed, signIn } from "./support";
import { dictionaries } from "../lib/dictionaries";
import type { Page } from "@playwright/test";

const OUT = path.resolve(__dirname, "../../farm2fork-backend/.qa/layout/web");
const SIZES = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];
const KEYS = Object.keys(dictionaries.en).filter((key) => key.includes("."));

type Step = { name: string; url: string; open?: (page: Page) => Promise<void> };
type Finding = { kind: string; page: string; what: string; where: string[] };

/** Runs in the browser: what is broken on the page as it is now. */
function inspect({ keys, urdu }: { keys: string[]; urdu: boolean }) {
  const found: { kind: string; what: string }[] = [];
  const width = document.documentElement.clientWidth;
  const label = (el: Element) =>
    `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")} "${(el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50)}"`;
  const visible = (el: Element) => {
    const box = el.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  // Content inside its own horizontal scroller, the map or a closed drawer is fine.
  const contained = (el: Element) => {
    for (let at = el.parentElement; at && at !== document.body; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (/(auto|scroll)/.test(style.overflowX) || at.matches(".leaflet-container,[inert],[aria-hidden=true]")) return true;
    }
    return false;
  };
  if (document.documentElement.scrollWidth > window.innerWidth)
    found.push({ kind: "page-scrolls-sideways", what: `${document.documentElement.scrollWidth - window.innerWidth}px` });
  for (const el of document.body.querySelectorAll("*")) {
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    const control = el.matches("button,input,select,textarea,img,a");
    if (!(ownText || control) || !visible(el) || contained(el) || el.closest("[aria-hidden=true],[inert],.sr-only")) continue;
    const box = el.getBoundingClientRect();
    if (box.right > width + 2 || box.left < -2) found.push({ kind: "off-screen", what: label(el) });
    if (!ownText) continue;
    const style = getComputedStyle(el);
    const hidesX = /(hidden|clip)/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2;
    const hidesY = /(hidden|clip)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 4;
    if (hidesX || hidesY)
      found.push({ kind: style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none" ? "truncated" : "clipped", what: label(el) });
  }
  const text = document.body.innerText;
  for (const key of keys) if (text.includes(key)) found.push({ kind: "raw-key", what: key });
  if (urdu) {
    if (![...document.querySelectorAll("[dir=rtl]")].length && document.documentElement.dir !== "rtl")
      found.push({ kind: "not-right-to-left", what: "no dir=rtl anywhere" });
    for (const line of new Set(text.split("\n").map((l) => l.trim()))) {
      if (!/[\u0600-\u06FF]/.test(line) && /[A-Za-z]{3,} [A-Za-z]{2,}/.test(line))
        found.push({ kind: "english-in-urdu", what: line.slice(0, 80) });
    }
  }
  return found;
}

/** Some pages poll, so a quiet network is waited for only so long. */
const idle = (page: Page) => page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined);

async function sweep(page: Page, area: string, steps: Step[]) {
  mkdirSync(OUT, { recursive: true });
  const findings = new Map<string, Finding>();
  const visited: string[] = [];
  for (const language of ["en", "ur"]) {
    for (const font of ["medium", "large"]) {
      await page.evaluate(([l, f]) => {
        localStorage.setItem("app_lang", l);
        localStorage.setItem("app_font_size", f);
      }, [language, font]);
      for (const step of steps) {
        console.log(`${area} ${language} ${font} ${step.name} (${findings.size} findings)`);
        await page.setViewportSize(SIZES[2]);
        await page.goto(step.url);
        await idle(page);
        try {
          await step.open?.(page);
        } catch (error) {
          findings.set(`not-opened|${step.name}`, { kind: "not-opened", page: step.name, what: String(error).split("\n")[0], where: [language] });
          continue;
        }
        await idle(page);
        await page.evaluate(() => document.fonts.ready);
        for (const size of SIZES) {
          await page.setViewportSize(size);
          // Two frames for the new size, then any transition it starts.
          await page.evaluate(async () => {
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            // Scroll-driven, paused and looping animations never finish: skip them.
            const ending = document.getAnimations().filter((a) => a.playState === "running" && a.timeline === document.timeline && a.effect?.getTiming().iterations !== Infinity);
            await Promise.all(ending.map((a) => a.finished.catch(() => null)));
          });
          const urdu = language === "ur" || step.url.startsWith("/ur");
          const at = `${language} ${font} ${size.width}`;
          visited.push(`${step.name} ${at} -> ${new URL(page.url()).pathname}`);
          for (const item of await page.evaluate(inspect, { keys: KEYS, urdu })) {
            const id = `${item.kind}|${step.name}|${item.what}`;
            const known = findings.get(id);
            if (known) known.where.push(at);
            else {
              findings.set(id, { ...item, page: step.name, where: [at] });
              if (!["english-in-urdu", "truncated"].includes(item.kind) && findings.size < 150)
                await page.screenshot({ path: `${OUT}/${area}-${findings.size}.png` });
              findings.get(id)!.where.push(`shot ${area}-${findings.size}.png`);
            }
          }
        }
        writeFileSync(`${OUT}/${area}.json`, JSON.stringify({ visited, findings: [...findings.values()] }, null, 1));
      }
    }
  }
  const list = [...findings.values()];
  expect(list.filter((f) => ["page-scrolls-sideways", "off-screen", "clipped", "raw-key"].includes(f.kind))
    .map((f) => `${f.kind} ${f.page}: ${f.what}`)).toEqual([]);
}

const pages = (...urls: string[]): Step[] => urls.map((url) => ({ name: url, url }));
const ids = { product: "", slug: "", order: "" };

test.describe.configure({ mode: "default" });
test.setTimeout(30 * 60_000);
test.use({ screenshot: "off", trace: "off", actionTimeout: 10_000, navigationTimeout: 30_000 });

test.beforeAll(async () => {
  seed();
  execHook("layout-data");
  const listed = await (await fetch("http://127.0.0.1:3102/api/products?search=Chaunsa")).json();
  ids.product = listed.data[0].id;
});

import { execFileSync } from "node:child_process";
function execHook(name: string) {
  execFileSync("node", ["qa/mobile-hooks.mjs", name], { cwd: path.resolve(__dirname, "../../farm2fork-backend"), stdio: "pipe" });
}

test("public pages", async ({ page }) => {
  await page.goto("/guides");
  const guide = await page.locator('a[href^="/guides/"]').first().getAttribute("href");
  await page.goto("/");
  await idle(page);
  const product = await page.locator('a[href^="/product/"]').first().getAttribute("href").catch(() => null);
  const marketing = ["about", "contact", "faq", "for-buyers", "for-farmers", "for-transporters", "glossary", "guides", "how-it-works", "privacy", "terms", "traceability"];
  await sweep(page, "public", pages(
    "/", ...marketing.map((p) => `/${p}`), guide!, "/ur", ...marketing.map((p) => `/ur/${p}`), `/ur${guide}`,
    ...(product ? [product] : []), "/trace", `/trace/${ids.product}`,
    "/login", "/signup", "/signup/buyer", "/signup/farmer", "/forgot-password", "/verify-email", "/order/complete", "/order/cancel",
  ));
});

test("buyer pages", async ({ page }) => {
  await signIn(page, "buyer");
  await expect(page).toHaveURL("http://localhost:3101/");
  const orders = await page.evaluate(async () =>
    (await fetch("http://localhost:3102/api/orders", { credentials: "include" })).json());
  const order = orders.data[0].id;
  await sweep(page, "buyer", [
    ...pages("/", "/?tab=cart", "/?tab=orders", "/?tab=feed", "/?tab=scan", "/account", "/account/edit", `/orders/${order}`, `/trace/orders/${order}`),
    {
      name: "product detail",
      url: "/",
      open: async (p) => { await p.locator(".product-card a, .product-card button").first().click(); },
    },
  ]);
});

test("farmer pages", async ({ page }) => {
  await signIn(page, "farmer");
  await expect(page).toHaveURL(/\/farmer$/);
  const tabs = page.locator("a:has(span.label), button:has(span.label)");
  await expect(tabs.first()).toBeVisible();
  const count = await tabs.count();
  const steps: Step[] = Array.from({ length: count }, (_, i) => ({
    name: `/farmer tab ${i + 1}`,
    url: "/farmer",
    // Below the desktop width the nav may be a drawer, so steps open at 1440.
    open: async (p) => { await p.locator("a:has(span.label), button:has(span.label)").nth(i).click(); },
  }));
  await sweep(page, "farmer", [...steps, ...pages("/farmer/location")]);
});

test("transporter and lender pages", async ({ page }) => {
  await signIn(page, "driver");
  await expect(page).not.toHaveURL(/\/login/);
  await sweep(page, "transporter", pages("/transporter", "/transporter?tab=shipments", "/transporter?tab=earnings"));
  await page.context().clearCookies();
  await page.goto("/login");
  await signIn(page, "partner");
  await expect(page).toHaveURL(/\/financial/);
  await sweep(page, "partner", pages("/financial"));
});

test("admin pages", async ({ page }) => {
  await signIn(page, "admin");
  await expect(page).toHaveURL(/\/admin/);
  await sweep(page, "admin", pages(...["dashboard", "users", "products", "orders", "moderation", "reviews", "loans", "payouts", "rate-lists", "reports", "config", "audit-logs"].map((p) => `/admin/${p}`)));
});
