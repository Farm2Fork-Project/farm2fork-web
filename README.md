# Farm2Fork web app

Buyer, farmer, and transporter routes use Firebase Auth plus the Nest API.
Browser-visible values are limited to `NEXT_PUBLIC_*` configuration; do not put
MongoDB, Redis, Fabric, Firebase Admin, JWT, or payment-provider secrets in
this application or image.

## Local development

Copy `.env.example` to `.env.local` and set the API base and Firebase web
configuration. The Nest service has the `/api` route prefix; `API_VERSION=v1`
is Swagger metadata, not a URL segment.

For local development:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/api
NEXT_PUBLIC_FIREBASE_PROJECT_ID=farm2fork-2a5b9
# Required by the Docker build; local HTTP derives the Firebase hosted domain.
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=farm2fork-2a5b9.firebaseapp.com
```

```bash
pnpm dev
```

The web app uses `http://localhost:3001` for both `dev` and `start`.
Run the backend separately on `http://localhost:3000`.

The backend must allow the exact web origin through `CORS_ORIGIN` and
`WEB_APP_ORIGIN`, for example `http://localhost:3001`. Browser requests use
credentialed, HTTP-only backend sessions and the `X-Farm2Fork-CSRF` header.

Local HTTP Google sign-in uses `signInWithPopup`. It does not use the
same-origin Firebase redirect helper because Firebase redirect authentication
opens its `authDomain` over HTTPS. Add `localhost` to Firebase Authentication's
Authorized domains before testing; Firebase projects created after April 2025
do not add it automatically.

## Docker runtime

No Compose `env_file` is used. Supply the public API base explicitly at build
and runtime:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:3002/api \
NEXT_PUBLIC_FIREBASE_PROJECT_ID=farm2fork-2a5b9 \
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=farm2fork-2a5b9.firebaseapp.com \
docker compose up --build
```

The web app is available at `http://localhost:3001`. `NEXT_PUBLIC_*` values are
embedded in the browser bundle during the image build, so rebuild after changing
the API base or Firebase auth domain.

## Firebase Google authentication setup

Google sign-in uses `signInWithPopup` on both local HTTP and deployed HTTPS
origins, with Firebase Auth initialized synchronously in memory so browsers
preserve the user gesture. This works with
`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com` without being
broken by third-party storage partitioning in modern browsers.

Next also serves Firebase redirect helpers through `/__/auth/*` and proxies
them transparently to the Firebase project. If you set
`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` to the exact HTTPS web authority serving
this app (and authorize `https://<web-domain>/__/auth/handler` in Firebase /
Google OAuth), redirect sign-in is used as a fallback only when a browser
blocks the popup.

Do not configure local HTTP as the Firebase redirect `authDomain`: that makes
the SDK open `https://localhost:3001` and causes `ERR_SSL_PROTOCOL_ERROR`.
Local development instead uses the project-hosted `firebaseapp.com` auth domain
and a popup.

## Sign in, sign up and account

One sign-in for every role, as real pages (no overlays):

| Route | What it is |
| --- | --- |
| `/login` | Email and password, Google, `?next=` support. After sign-in the role from `GET /auth/me` decides where you land: buyer `/`, farmer `/farmer`, financial partner `/financial`, admin `/admin/dashboard`, transporter `/transporter` (the mobile-app page). Admins and financial partners use the same Firebase flow, so there is no separate staff entrance. |
| `/signup` | One decision: Buyer, Farmer or Transporter (transporters are sent to the mobile-app page). `/signup?continue=1` is where a Google or just-verified account that has no role yet lands. |
| `/signup/buyer`, `/signup/farmer` | Three short steps (Account, About you / Your farm, Identity or Location and ID). The step is in `?step=`, so browser Back and Forward work. Typed values are kept in `sessionStorage` (never the password). Phone numbers are sent as E.164, CNIC is validated live. A buyer who chooses Individual is not asked for a business name (their own name is sent, because the API still requires one). |
| `/verify-email`, `/forgot-password` | Resend with a cooldown, an "I've verified" check, clear states. |
| `/account`, `/account/edit` | Profile for every role: photo, name, phone, role details, language and text size, notifications, help links, sign out. Edit uses `PATCH /auth/me/profile` (and `PATCH /farmers/me/farm-location`); the photo is cropped inline to a 512px JPEG and uploaded with `PUT /auth/me/avatar`. See `../farm2fork-backend/docs/profile-and-avatar.md`. |

Old links still work: `/?auth=login`, `/?auth=signup` and `/farmer?signup=true` redirect (see `redirects()` in `next.config.ts`; the old query string is passed along and ignored), `/admin/login` redirects to `/login?next=/admin/dashboard`, and visiting `/farmer`, `/financial` or `/admin/*` signed out sends you to `/login?next=…`. These pages are `noindex` and are not in the sitemap.

Where things live: `components/auth/*` (screens), `lib/auth/*` (role routing, validation, error messages, drafts, the shared `useAuthFlow`, `usePortalSession` and `useSignOut` hooks), `components/account/*` and `lib/account/*` (profile, avatar, edit form), `components/ui/InlineConfirm.tsx` (the two-step "Are you sure?" button used instead of confirmation dialogs), strings in `lib/dictionaries-auth.ts` and `lib/dictionaries-account.ts` (English and Urdu), styles in `app/auth.css` (`.af-*`) and `app/account.css` (`.ac-*`, `.ic-*`, `.fl-*`).

Avatars come from `user.avatarUrl` (a Cloudinary URL built by the API, or a root-relative path in local development). The web app needs no Cloudinary keys.

Transporters work from the mobile app: `/transporter` is an information page and the sign-up card points at it.

## Local marketplace simulator walkthrough

The local payment simulator is deliberately a development-only stand-in for a
payment provider. It is not a Firebase or media feature, and no Cloudinary
configuration is required for this flow.

1. Register as a farmer and create an active listing.
2. Register as a buyer, add that listing to the cart, and submit an order.
3. Open Buyer **Orders** and select **Simulate payment success** for the
   pending payment. The API marks the order paid and makes the delivery
   claimable.
4. Register as a transporter, open **Shipments**, claim the available delivery,
   and progress it from `assigned` to `picked_up`, `in_transit`, and
   `delivered`. Each status update requires a delivery note.
5. Refresh Buyer **Orders** and Farmer **Orders** to see the shared lifecycle
   state and shipment history.

Automated checks do not create Atlas data or simulate marketplace payments.

## Verification

```bash
CI=true pnpm test
CI=true pnpm run build
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000/api docker compose build
```

## SEO, GEO and AEO

Public pages are server-rendered and indexable; the signed-in portals
(`/admin`, `/farmer`, `/transporter`, `/financial`, `/order`, `/account`) and the
sign-in pages (`/login`, `/signup/*`, `/verify-email`, `/forgot-password`) are `noindex`.

Environment (all `NEXT_PUBLIC_*`, baked in at build time):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Deployed HTTPS origin, no trailing slash. Drives canonicals, sitemap, Open Graph and JSON-LD. **Set it for every production build.** |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Enables `/contact` and the Organization `contactPoint`. Without it `/contact` is a 404 and is left out of the sitemap. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Search Console and Bing Webmaster Tools verification tags. |

Where things live:

- `lib/seo/pages.ts` is the registry of public pages (title, description, dates, priority). The sitemap, nav, footer, `/llms.txt` and the tests all read it.
- `lib/content/` holds the page copy as typed data: `site-pages.ts`, `faqs.ts`, `glossary.ts`, `legal.ts` and `guides/`. Strings accept `[label](/path)` links and `**bold**`.
- `lib/seo/jsonld.tsx` builds the structured data (Organization, WebSite, WebPage, Article, FAQPage, HowTo, BreadcrumbList, DefinedTermSet, ItemList).
- Generated: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/opengraph-image` (and one per guide), `/llms.txt`, `/llms-full.txt`.

To add a guide: create an `Article` in `lib/content/guides/`, add it to `GUIDES` in `lib/content/guides/index.ts`, then run `pnpm test`. `test/seo.test.ts` checks title and description lengths, broken internal links, answer-first summaries and that no invented user counts or testimonials slip in.

### Urdu pages (`/ur/*`)

Every public page also exists in Urdu at `/ur` + its English path (`/about` -> `/ur/about`, `/` -> `/ur`). The client-side language toggle inside the app is unchanged; the Urdu URLs exist so search engines and AI assistants can index Urdu content.

- Urdu copy lives in `lib/content/ur/` and mirrors the English modules one to one (same section ids, block types, FAQ order, guide slugs and dates). Titles, descriptions and nav labels are in `lib/seo/pages-ur.ts`; interface strings (nav, headings added by the layout) are in `lib/seo/ui.ts`. Links inside Urdu copy are written as `/ur/...`; links into the signed-in app (`/signup`, `/signup/farmer`, `/login`) stay as they are.
- The English registry path is the key that ties a page to its translation (`pageFor(path, "ur")`, `localePath(path, "ur")`). `components/site/*` take a `locale` prop and the shared `components/site/views/*` render both languages, so the English pages and the Urdu ones cannot drift in layout.
- `buildMetadata({ path, locale })` emits the canonical URL and `hreflang` alternates (`en`, `ur`, `x-default` = English). The sitemap lists every page once per language, each entry with the same alternates. `/llms.txt` has an Urdu section and `/llms-full.txt` appends the Urdu text. JSON-LD sets `inLanguage` per page.
- Urdu pages put `lang="ur" dir="rtl"` on the page's outermost element (`PageShell`), not on `<html>`: a single root layout cannot know the locale statically. Making `<html lang>` follow the page would mean either moving the whole app under `app/[lang]` (see `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`) or splitting into two root layouts with `global-not-found`; neither was worth the risk to the portals for the pilot.
- Share cards (`opengraph-image`) are English only; Urdu pages reuse them.
- To add a page: add the English page, then its Urdu content module and an entry in `URDU_PAGE_META`/the route folder under `app/ur/`. `pnpm test` fails until every English page has an Urdu counterpart with matching structure.
- The Urdu text is a first translation and still needs a native-speaker review (see `docs/urdu-review.md`).

Do not add a root-level `app/loading.tsx`: it wraps every page in a Suspense
boundary, and React then streams large public pages after a "Loading…"
placeholder, which hides the content from crawlers that do not run JavaScript.
Portal loading states live in each portal folder.
