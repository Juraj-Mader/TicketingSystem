# Perfora website

The website for the [ticketing backend](../README.md): a ticket shop for concerts, sport, theatre
and festivals in Slovakia and Czechia, plus an **Under the hood** page that explains how the Java
services book a seat exactly once. It is a portfolio project: no real tickets are sold.

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Motion, Zod and
Vitest. Slovak, Czech and English, each under its own URL (`/sk`, `/cs`, `/en`).

## Pages

| Path                         | What it is                                                              |
|------------------------------|-------------------------------------------------------------------------|
| `/{lang}`                    | Home: hero, upcoming events, how booking works, venues, reviews, FAQ, help desk with the contact form |
| `/{lang}/events`             | All events, filtered by category, city and dates (the filters live in the URL) |
| `/{lang}/events/{id}`        | One event: programme, venue, map (after consent) and the booking panel  |
| `/{lang}/my-tickets`         | Your bookings with their status; pending ones update by themselves      |
| `/{lang}/under-the-hood`     | Architecture, booking flow, failure handling, security, API and trade-offs |
| `/{lang}/privacy`, `/cookies`, `/terms` | Legal pages                                                 |

A path without a language (`/`, `/events`) redirects to the visitor's language: the one they
picked before (`NEXT_LOCALE` cookie), else the browser's, else English (`proxy.ts`).

## Running it locally (Windows)

You need Node.js 22 or newer. If you don't have it:

```powershell
winget install OpenJS.NodeJS.LTS
```

Then, from the repository root:

```powershell
cd web
npm install
npm run dev
```

Open http://localhost:3000. No backend, keys or `.env` file are needed: by default the site runs
on sample data in your browser.

| Command             | What it does                                     |
|---------------------|--------------------------------------------------|
| `npm run dev`       | Development server with hot reload               |
| `npm test`          | Unit tests (Vitest)                              |
| `npm run typecheck` | Generates route types, then checks TypeScript    |
| `npm run lint`      | ESLint                                           |
| `npm run build`     | Production build (every page is prerendered)     |
| `npm start`         | Serves the production build                      |

CI runs lint, type-check, tests and build on every push that touches `web/`
(`.github/workflows/web.yml`).

## Sample data and live mode

`NEXT_PUBLIC_DATA_MODE` chooses where bookings go.

- **`mock` (default):** a client in the browser (`lib/api/mock.ts`) that answers exactly like the
  backend: the same response shapes, the same error codes, 1–10 tickets per booking, 5 bookings a
  minute with `Retry-After`, a booking that is `PENDING` for about 1.5 seconds and then `CONFIRMED`
  or `REJECTED` / `SOLD_OUT`. Seats left and bookings are kept in `localStorage`; **Reset demo** on
  My tickets starts over. The sign-in is a single "Continue as demo customer" button: there is no
  username or password field anywhere on the site.
- **`live`:** `lib/api/http.ts` calls the gateway at `NEXT_PUBLIC_API_BASE_URL` with the same
  endpoints the README lists. The catalogue works as is (it is public). Booking needs three more
  steps before it works from a browser:
  1. A real sign-in: Authorization Code with PKCE against Keycloak's `ticketing-web` client, and
     its access token passed to `createHttpApi({ getToken })` in `lib/api/client.ts`.
  2. The website's callback URL added to `ticketing-web`'s `redirectUris` in the realm.
  3. CORS on the gateway for the website's origin (the gateway has no CORS configuration yet).

## Environment variables

Copy `.env.example` to `.env.local`. All of them are optional locally.

| Variable                         | Used for                                                                 |
|----------------------------------|--------------------------------------------------------------------------|
| `NEXT_PUBLIC_SITE_URL`           | Canonical links, sitemap, share images. Set it to the real address in production |
| `NEXT_PUBLIC_DATA_MODE`          | `mock` (default) or `live`                                               |
| `NEXT_PUBLIC_API_BASE_URL`       | The gateway, for live mode (default `http://localhost:8090`). Also added to the CSP |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile widget. Empty = Cloudflare's test key (always passes) |
| `TURNSTILE_SECRET_KEY`           | Server-side Turnstile check. Empty = Cloudflare's test secret            |
| `RESEND_API_KEY`, `CONTACT_TO`   | Sends contact messages through Resend. Empty = the message is only logged (topic and length) and the form still says it was sent |
| `CONTACT_FROM`                   | Sender address for Resend (default `Perfora <onboarding@resend.dev>`)    |

Variables starting with `NEXT_PUBLIC_` end up in the browser. Keep the other three secret.

## Deploying to Vercel

1. Import the repository in Vercel and set **Root Directory** to `web`. The framework (Next.js)
   and the build command are detected.
2. Add the environment variables above (at least `NEXT_PUBLIC_SITE_URL`).
3. Deploy. Vercel Web Analytics needs no setup: the script loads only after a visitor allows
   analytics in the cookie banner.

**Cloudflare Turnstile:** in the Cloudflare dashboard, add a Turnstile widget for your domain,
then put its site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and its secret in
`TURNSTILE_SECRET_KEY`. Until then the test keys accept everyone.

**Resend:** verify your sending domain in Resend, then set `RESEND_API_KEY`, `CONTACT_TO` and
`CONTACT_FROM`.

## How the parts work

- **Contact form** (`app/api/contact/route.ts`, logic in `lib/contactHandler.ts`): Zod validation
  (shared with the form), a hidden honeypot field, Turnstile, and at most 5 messages per IP
  address per 15 minutes. The limit lives in memory: each server instance counts on its own and a
  restart forgets, which is enough for a contact form but not a hard guarantee on serverless.
- **Cookie consent** (`lib/consent.ts`, `components/consent/ConsentManager.tsx`): a banner on the
  first visit with equal-weight Accept all and Reject non-essential buttons, and a preferences
  dialog. The choice is kept in the `perfora_consent` cookie for 180 days; raising
  `CONSENT_VERSION` asks everyone again. Analytics (Vercel Web Analytics) and external media
  (OpenStreetMap maps) load only after consent; **Cookie settings** in the footer reopens the
  dialog. Everything the site stores is listed in `content/storage.ts` and on the cookie page.
- **Security headers** (`lib/securityHeaders.ts`, applied in `next.config.ts`): a Content Security
  Policy limited to this site, Cloudflare Turnstile, OpenStreetMap and Vercel's scripts, plus
  `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS in
  production. Pages are prerendered, so scripts can't carry a per-request nonce and the policy
  allows inline scripts, as Next's guide describes for static sites.
- **SEO**: per-page titles, descriptions, canonical URLs and `hreflang` alternates
  (`lib/seo.ts`), `sitemap.xml`, `robots.txt`, a share image per language
  (`app/[locale]/opengraph-image.tsx`) and JSON-LD for the organisation, the website, the FAQ and
  breadcrumbs. There is deliberately **no `Event` markup**: the events are invented and must not
  appear as real listings in search results.
- **Texts**: interface strings in `messages/{en,sk,cs}.ts`, page content in `content/`. The
  English file defines the shape; TypeScript fails the build if a translation misses a key.

## Launch blockers

Perfora is a fictional company. The legal pages say so and name the project's author
(`site.operator.author` in `content/site.ts`) as the person responsible; the only social link is the
GitHub repository. Before the site goes public:

- [ ] `NEXT_PUBLIC_SITE_URL` set to the real address.
- [ ] Real Turnstile keys (without them the form has no bot protection).
- [ ] Resend keys and a verified domain. The privacy policy sends people to the contact form, so
      without these, privacy requests reach no one.
- [ ] If the site is ever run under a real name: the operator's details in `content/site.ts` and
      the legal pages rewritten for that operator's actual situation.
- [ ] For live mode: the three steps in "Sample data and live mode" above.

## Project layout

```
app/[locale]/        pages (one folder per route) and the layout with header and footer
app/api/contact/     the contact form's route handler
components/          layout, booking, events, tickets, consent, sections per page, UI kit, motion
content/             catalogue, event descriptions, page copy, legal texts, storage list
lib/                 API clients (mock + HTTP), formatting, filters, consent, SEO, headers
messages/            interface strings per language
proxy.ts             language redirect for paths without a language
```
