# Perfora: website for the Ticketing System

Date: 2026-12-28 · Status: draft for approval

## 1. Intent

The Ticketing System repo is a Spring Boot microservice backend (gateway, inventory, booking,
order, Kafka, Keycloak, MySQL) built as a learning and portfolio project. It has no frontend.
The owner wants a website for it, deployed on Vercel, that they will connect more deeply to the
backend later.

The site does two jobs at once (owner chose "both"):

1. **A ticket shop** for an invented brand, **Perfora** (from perforácia / perforace /
   perforation, the torn edge of a ticket, so it reads the same in SK, CZ and EN). Visitors browse
   events, open an event, pick tickets and book. Until the backend is hosted publicly, everything
   runs on sample data in the browser; one setting later switches it to the real gateway + Keycloak.
2. **An "Under the hood" showcase** that explains how the backend works (architecture, booking
   flow through Kafka, security layers, error codes, tech stack) for recruiters and developers.

The site is built to the owner's premium-website template, kept verbatim in
[2026-12-28-perfora-web-template.md](2026-12-28-perfora-web-template.md). Its rules apply unless
this document says otherwise. The palette, ticket and logo-mark mockups the owner chose from are in
[2026-12-28-perfora-web-mockups.html](2026-12-28-perfora-web-mockups.html) (palette A, type pairing 3).

## 2. Goals, non-goals, anti-goals

**Goals**
- A rich, original, trilingual (SK + CZ + EN) site that looks like a bespoke agency build.
- A booking flow that works end to end on sample data and behaves like the real API (same
  shapes, same limits, same error codes), so going live later is a data-source switch, not a rewrite.
- A strong "Under the hood" page that makes the backend work visible.
- Deploys to Vercel from the `web/` folder with zero manual fixes; runs locally on Windows.

**Non-goals**
- No database or admin dashboard of its own (owner's choice: the Java backend owns the data).
- No real payments, no real ticket sales.
- No live connection to the backend in this phase (only the switch and the client code for it,
  see §9).
- No changes to the Java services.

**Anti-goals (would make it a failure even if it works)**
- Looking "vibe coded": generic SaaS hero + three icon cards + stock layout. The owner explicitly
  asked for standard navigation that still looks interesting.
- Anyone mistaking it for a real ticket seller. It is public and uses real venue names, so it must
  say clearly that it's a demo (§8.3).
- Showy reviews: the owner wants them small and quiet.
- Collecting real credentials or personal data it doesn't need.

## 3. Constraints

- **Vercel hosts only the website.** The backend (Docker Compose: Kafka, two MySQL, Keycloak,
  Grafana) cannot run there.
- **The backend's event data is thin:** an event is `{ eventId, event (name), capacity,
  venue { id, name, address, totalCapacity }, ticketPrice }`. There is no date, category, city,
  description or image. The site needs those, so it keeps them as its own content keyed by
  `eventId` and merges them with API data (§9).
- Booking request `{ eventId, ticketCount }`, 1–10 tickets (`MAX_TICKETS_PER_BOOKING = 10`);
  response `{ userId, eventId, ticketCount, totalPrice }`. Rate limit: 5 bookings per minute per
  user, answered as 429 ProblemDetail with `Retry-After`. The 10-ticket cap and the rate limit are
  on the `owasp-hardening` branch, not yet on `master`; the site mirrors them anyway.
- Errors are ProblemDetail JSON with a stable `code` (`VALIDATION_FAILED`, `EVENT_NOT_FOUND`,
  `VENUE_NOT_FOUND`, `CUSTOMER_NOT_FOUND`, `NOT_ENOUGH_TICKETS`, `CAPACITY_CONFLICT`,
  `INVENTORY_UNAVAILABLE`), plus 401/403 from the gateway and 503 from the circuit breaker.
- Keycloak realm `ticketing-security-realm` already has a public PKCE client `ticketing-web`.
- **Node.js is not installed on the owner's PC.** It's needed for local preview and builds.
  Vercel builds in the cloud. Install Node 24 LTS before implementation.
- Windows (PowerShell) for local dev, Linux on Vercel: no Unix-only scripts, LF line endings.
- The site lives in this repo under `web/`, on branch `web-frontend` (cut from `master`). The
  Vercel project uses `web` as its root directory.

## 4. Approaches considered

1. **Next.js (App Router) with per-language URLs** (`/sk`, `/cs`, `/en`): statically generated
   pages, route handlers for the contact form and consent, a server-side place for Keycloak login
   and API calls later (tokens never in browser JS). Slightly more setup than an SPA. **Chosen.**
2. **React + Vite SPA:** simplest and fully static, but one URL for all languages (weak SEO),
   the contact form needs separate serverless functions, and the later login keeps tokens in the
   browser.
3. **Astro with React islands:** fastest pages, but the template wants scroll-linked motion in
   every section, so most of the site would be React islands anyway; the shop flow fits Next better.

The owner picked 1 because it is Vercel's native pairing, gives real per-language URLs, and leaves
a clean server layer for the later backend connection.

## 5. Decisions made with the owner

| Topic | Decision |
|---|---|
| Purpose | Ticket shop + "Under the hood" showcase |
| Languages | SK + CZ + EN, with a language switcher |
| Navigation | Standard (links in the bar on desktop, drawer on mobile), but distinctive, not templated |
| Header width | Fullwidth. Empty areas get **3D ticket objects**, allowed to be cut off at the edge |
| Submenus | Yes, dropdowns |
| Buttons | Soft Rounded |
| Footer width | Fullwidth |
| Hero height | Standard (content-driven) |
| Reviews | Small and quiet, not a showpiece |
| Backend / admin | No own DB or admin; sample data now, Java backend later |
| Cookie banner | Yes, full GDPR banner + preferences |
| Palette | A "Birch & Pine" (from the mockups) |
| Fonts | 3 "Ticket printer": Martian Mono + IBM Plex Sans |
| Site structure | As played back in the conversation (§7), approved |

## 6. Visual system

### 6.1 Palette "Birch & Pine" (complementary)

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3EFE6` | page background |
| `surface` | `#FBF9F4` | cards, ticket faces, header when solid |
| `sage` | `#DCE6D7` | tints, active nav pill, alternating sections |
| `forest` | `#1E3A2B` | headings, primary buttons, high-contrast blocks |
| `stamp` | `#C4583A` | accent fills, large text, ticket bands, focus glow |
| `stamp-ink` | `#A9462B` | accent for small text (4.5:1 on paper) |
| `ink` | `#18221C` | body text |
| `muted` | `#55635A` | secondary text |
| `line` | `#D5D2C7` | hairlines, perforations |
| `grid` | `#C9C5B8` | dot-matrix texture |

Builder may derive in-between shades (for example a darker `forest-900` for the footer and
hover states), but must not introduce new hues. All text pairs must meet WCAG AA. `stamp`
never carries small text.

### 6.2 Typography "Ticket printer"

- **Display / headings:** Martian Mono (variable weight and width), 600–800, slight negative
  tracking. Wide letters, so sizes stay moderate: h1 `clamp(1.75rem, 5.2vw, 4rem)`, h2
  `clamp(1.5rem, 3.8vw, 2.75rem)`, h3 about 1.25–1.5rem.
- **Body:** IBM Plex Sans 400/500/600, 17px base (1.0625rem), line-height 1.6, measure about 65ch.
- **Labels, codes, dates, seats, prices:** Martian Mono at a narrower width, 12–13px, uppercase,
  letter-spacing 0.08–0.12em.
- **Scale:** modular, ×1.2 on mobile, ×1.333 from `lg` up.
- **Loading:** both via `next/font/google`, subsets `latin` + `latin-ext` (needed for
  ď ľ ň ř ů ě), `display: swap`, self-hosted at build time.
- Check at 320px that no heading or word in any of the three languages overflows. Use
  `overflow-wrap: anywhere` / `hyphens: auto` on headings as a safety net.

### 6.3 Shape, texture, signature objects

- **Buttons:** Soft Rounded (radius about 10px). Primary = forest fill; secondary = forest
  outline. Hover: fill sweeps in from the left, the label slides up and is replaced by a duplicate,
  and the arrow shifts. Press: `active:scale-[0.98]`. Never underline-only. Labels never wrap
  (`whitespace-nowrap`); on ≤370px button rows stack.
- **3D tickets:** a reusable `<Ticket3D>` component built in CSS (no images). It has a perforated
  stub (masked notches + dashed tear line), a colored band, Martian Mono details (event, date,
  gate, seat) and a CSS barcode. It takes props for content, tilt and color variant. It uses
  `perspective` + rotate transforms with scroll-linked tilt and drift. It is placed in empty areas,
  often cut off at the viewport edge: hero right side, the promise section, the Under-the-hood
  header, the footer edge and the 404 page. Always `aria-hidden`, and it never causes horizontal
  scroll (parent `overflow: clip`).
- **Texture:** fine dot matrix (`grid` color) + soft sage radial glow + subtle SVG grain in the
  hero. The same grain and dot matrix appear at lower intensity behind the help-desk form.
- **Perforation motif:** dashed perforation lines with half-circle notches are used as section
  dividers and inside cards. Sparingly, at most one per section.
- **Favicon:** an inline SVG of a forest rounded square with a notched top edge (like the
  mockup's logo mark) and a small stamp-colored dot. Also used for the manifest icons.

## 7. Information architecture

Routes (all under a locale segment `[locale]` = `sk` | `cs` | `en`):

| Route | Content |
|---|---|
| `/` | redirects by `Accept-Language` to a locale; fallback `en` |
| `/[locale]` | Home (below) |
| `/[locale]/events` | All events: filters for city, category (Concerts, Sport, Theatre, Festivals) and date range; filter changes animate the grid with shared layout |
| `/[locale]/events/[id]` | Event detail: name, date, venue + address, price, seats-left meter, description, line-up/program, ticket count 1–10, Book; venue map (consent-gated) |
| `/[locale]/under-the-hood` | Showcase (below) |
| `/[locale]/my-tickets` | Tickets booked in this browser (demo) |
| `/[locale]/privacy`, `/cookies`, `/terms` | Legal pages |
| 404 | Custom, with a torn 3D ticket |

**Home sections, in order:**
1. **Hero** (standard height): kicker, headline "Your seat, counted exactly once." (localized),
   a 2–4 sentence value statement, primary CTA "Browse events", secondary "How it works"
   (to Under the hood). Trust details: seats-left counter for the next event, "max 10 per
   booking", cities. 3D tickets cut off on the right.
2. **This week:** a horizontal, draggable rail of upcoming events. Each card has a date stub,
   venue, price and a seats-left meter.
3. **The promise:** why Perfora never oversells, in plain words. One-step seat count, 10-ticket
   cap, fair pace (5 bookings a minute), what happens when an event sells out mid-booking. A
   multi-paragraph editorial block with a 3D ticket in the empty column.
4. **How booking works:** 4 steps (choose → sign in → book → ticket arrives) in a sticky
   scroll section, with the ticket visual updating per step.
5. **Venues** (`#venues`): SK and CZ venues with address, capacity and upcoming-event count;
   each row expands to that venue's upcoming events. Not a card grid (for example a ledger/list
   layout with hover reveal). *Builder's call (reviewer question): Venues is a Home section, not
   its own page. The nav and footer "Venues" links go to `/[locale]#venues`, and the consent-gated
   map appears only on event detail pages.*
6. **Reviews:** compact Embla slider. Short fan quotes, star rating, first name + city, small
   type, all slides equal prominence, arrows + dots, swipe, pause-on-hover autoplay. Visibly
   modest in size.
7. **FAQ:** 7 questions (sold out, ticket limit, accounts, refunds, transfers, accessibility,
   demo status), with thorough answers. Accordion with grid-rows height animation and a rotating +.
8. **Help desk:** closing pitch, contact email, hours, response time, and the contact form on a
   textured surface.

**Under the hood sections:** intro; animated architecture diagram (gateway, three services,
Kafka, MySQL, Keycloak; the booking path lights up on scroll); booking flow step by step,
mirroring the README's 6 steps, including the sold-out-in-the-meantime case; security layers
(JWT checked twice, issuer/audience, roles, default deny, rate limit, brute-force protection,
non-root containers); error codes table (from §3); tech stack; known trade-offs (honest, from the
README); GitHub link.

**Navigation:**
- Fullwidth sticky header, transparent over the hero, turning into a solid `surface` bar with a
  hairline on scroll; hides on scroll down and returns on scroll up.
- Logo wordmark with notched mark. Links: Events ▾, Venues, Under the hood ▾, Help. Social icons.
  Language switcher (SK / CZ / EN). CTA "My tickets" (with count badge).
- Active and hover state: a sage pill that slides between links (shared layout).
- **Events ▾:** Concerts, Sport, Theatre, Festivals, each with a one-line description and an
  icon; links to filtered `/events`.
- **Under the hood ▾:** Architecture, Booking flow, Security, API & errors (anchors).
- Dropdowns open on hover and on click/keyboard, with a rotating chevron, a spring open and
  staggered items.
- **Mobile drawer:** feeds down from the header like a ticket coming out of a printer (clip-path
  reveal + slight paper curl), staggered links, nested accordions for the dropdowns, social icons,
  language switcher, CTA. Burger morphs to X; focus trap; closes on Escape and backdrop click.
  Must fit at 320px.

The language switcher shows `SK`, `CZ`, `EN`; the CZ URL segment is `cs` (`<html lang="cs">`).

**Footer** (fullwidth, `forest` background, paper text):
- Brand block: summary + contact.
- Columns: Explore (Home, Events, Venues, My tickets); Categories (the four); Under the hood
  (Architecture, Booking flow, Security, API & errors, GitHub); Legal (Privacy, Cookies, Terms,
  **Cookie settings** button).
- Social icons. An oversized outlined "PERFORA" watermark in Martian Mono at low opacity, clipped
  inside the footer. A 3D ticket peeking from an edge.
- Bottom bar: © current year, language switcher, the demo notice.

**Social icons** (header, drawer, footer; icons only, `aria-label`, placeholder URLs):
Instagram, Facebook, TikTok, YouTube, Spotify, and GitHub (the real repo URL
`https://github.com/Juraj-Mader/TicketingSystem`).

## 8. Behaviour

### 8.1 Booking in sample-data mode
- Sample data: about 12 invented events (made-up artists and titles) across real SK/CZ cities
  and venues, spread over the next months relative to the build date. Event id 1 mirrors the
  backend's sample event (Tehelné pole, Bratislava). Prices in EUR (CZ locale still shows EUR,
  with a note). Each event has localized descriptions in all three languages.
- Sign-in: a modal "Continue as demo customer" (the backend's demo customer). **There is no
  username or password field.** Login state is kept in `sessionStorage`.
- Booking validates 1–10 tickets, checks seats left, and enforces 5 bookings per rolling minute.
  It answers with the same shapes as the API: `BookingResponse` on success; ProblemDetail with
  `VALIDATION_FAILED` / `NOT_ENOUGH_TICKETS` / 429 + retry seconds on failure. The UI shows
  friendly localized messages for each code.
- Seats left and booked tickets persist in `localStorage` (strictly necessary for the feature the
  user asked for). A "Reset demo" control sits on My tickets.
- Success shows an animated printed ticket (Ticket3D) and adds it to My tickets.

### 8.2 Contact form (help desk)
- Fields: name, email, topic (select), message, consent checkbox. Client and server validation
  with zod; a honeypot field; Cloudflare Turnstile (official test keys when env keys are missing).
- `POST /api/contact` route handler: validates, verifies Turnstile, and applies a best-effort
  per-IP rate limit (in memory, documented as not durable on serverless). If `RESEND_API_KEY` +
  `CONTACT_TO` are set it sends via Resend; otherwise it logs a simulated send and returns success
  in dev. Secrets server-side only.

### 8.3 Demo notice
A slim strip at the very top of the header ("Demo project: no real tickets are sold"), localized
and dismissible for the session. The same line is in the footer bottom bar, and stated in the
Terms page and the FAQ.

### 8.4 Cookie consent
- Banner on first visit (spring slide-up) explaining storage use, with links to the Cookie and
  Privacy policies. Buttons: Accept all, Reject non-essential, Customize.
- Preferences modal: expandable categories with a cookie/storage table (name, provider, purpose,
  duration), toggles, Save selection.
  - **Strictly necessary:** `perfora_consent` cookie (180 days, stores choices + version); the
    `NEXT_LOCALE` cookie; demo booking `localStorage`; Turnstile.
  - **Analytics:** Vercel Web Analytics, loaded only after consent.
  - **External media:** OpenStreetMap embed on event/venue pages. Until consent, show a
    placeholder with "Load map" (which grants the category).
- The footer "Cookie settings" button reopens the modal at any time. Changing consent takes
  effect without a reload where possible.

### 8.5 Motion
- Library: `motion` (Framer Motion). All reveals are **bidirectional and scroll-linked**
  (`useScroll` with `offset: ["start end", "end start"]` → `useTransform` → `useSpring`), never
  fire-once. Shared primitives like `<ScrollReveal>` and `<ParallaxLayer>` keep it consistent.
  Stagger in grids and lists comes from offset ranges.
- Per-part effects: header glass and hide on scroll; nav pill slide; dropdown spring; printer-feed
  drawer; hero choreographed entrance + ticket parallax and tilt; button sweep and slide; cards
  lift with a perforation highlight; architecture diagram path draws on scroll; sticky steps;
  slider spring; FAQ grid-rows expand; modal and banner spring with backdrop blur; form focus and
  success-print animation; footer watermark drift.
- `prefers-reduced-motion`: all scroll-linked transforms off, content visible immediately, only
  opacity fades of ≤150ms.
- GPU-only properties (transform, opacity, filter used sparingly). Target 60fps.

## 9. Data layer and the later live switch

- `web/lib/api/types.ts`: TypeScript types mirroring the backend DTOs exactly
  (`EventInventoryResponse`, `VenueInventoryResponse`, `BookingRequest`, `BookingResponse`,
  `ProblemDetail` with `code`, `ErrorCode` union).
- `web/lib/api/client.ts`: interface `TicketingApi { listEvents, getEvent, getVenue,
  createBooking }`. Two implementations:
  - `mockApi`: sample data + the rules in §8.1.
  - `httpApi`: calls `TICKETING_API_URL` (gateway) with a bearer token and parses ProblemDetail.
    Written and typed, but not wired to a login in this phase.
- Selected by `NEXT_PUBLIC_DATA_MODE=mock|live` (default `mock`).
- `web/content/events.ts`: site-owned content per `eventId` (date, city, category, localized
  description, program, hero tint). The UI always works with a merged `EventView` = API data +
  content.
- Live login later: Auth.js with the Keycloak provider. That will likely need a confidential
  client or PKCE settings in the realm; this is noted in the README as next steps, not built now.
- *Builder's call (reviewer question):* `httpApi` is **server-only** (`import "server-only"`),
  called from route handlers and server components, never from the browser. Pages read through a
  `getEvents()` / `getEvent()` layer that today returns mock data at build time and in the client
  store. Every inventory `GET` on the gateway needs a `user`/`admin` token, so showing live
  seats-left to signed-out visitors needs a backend decision later. Either allow anonymous
  `GET /api/v1/inventory/**` at the gateway, or add a read-only machine client. The web README's
  next steps list both. Nothing in this phase depends on which one.

## 10. Internationalisation

- `next-intl`. Messages in `web/messages/{sk,cs,en}.json`. Long-form copy (promise, FAQ, Under
  the hood, legal) lives in typed content modules per locale under `web/content/`.
- `/` negotiates the locale; the switcher keeps the current path. `hreflang` alternates on every
  page. Dates, numbers and currency use `Intl` per locale.
- All copy written natively in all three languages, rich and specific (no lorem ipsum, no
  machine-literal phrasing). SK is the reference tone.

## 11. Security, SEO, performance

- **Headers** in `next.config.ts`: CSP (self; Turnstile `challenges.cloudflare.com`; Vercel
  Analytics; OSM tiles/embeds; relaxed in dev for HMR), `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` (camera, mic, geolocation off), HSTS in production.
- **SEO:** metadata + OG/Twitter per page and locale; `sitemap.ts`, `robots.ts`; canonical
  URLs; JSON-LD for Organization, WebSite, FAQPage and BreadcrumbList. **No `Event` structured
  data**, so made-up events never appear as real listings in search results. A generated OG image
  per locale (`opengraph-image.tsx`) with a ticket motif.
- **Performance:** static generation for all pages × locales; fonts self-hosted; no raster
  images needed (tickets are CSS/SVG); client components only where interactive; Lighthouse
  ≥ 90 on mobile for performance, accessibility, best practices and SEO.
- **Accessibility:** keyboard-complete nav, dropdowns, slider, accordion, modals; visible
  focus rings (stamp glow); focus trap in drawer/modals; `aria-live` for booking and form results.

## 12. Tooling and project layout

- Latest stable at install time: Next.js (App Router, Turbopack), React, TypeScript (strict),
  Tailwind CSS v4 (`@theme` tokens from §6), `motion`, `embla-carousel-react` (+ autoplay),
  `next-intl`, `zod`, `lucide-react`, `react-icons` (`si`/`fa6` for brands), `@vercel/analytics`,
  `resend`, `@marsidev/react-turnstile` (or equivalent).
- Layout: `web/app/[locale]/…`, `web/components/{layout,sections,ui,tickets,motion}`,
  `web/content`, `web/messages`, `web/lib/{api,consent,i18n}`.
- One master container: `.site-container` = `max-w-[1360px] mx-auto w-full px-4 sm:px-6 lg:px-8`,
  used by every section. The fullwidth header and footer use the same horizontal padding.
- Scripts: `dev`, `build`, `start`, `lint`, `typecheck`; no Unix-only commands. `.env.example`
  documents every variable. `web/README.md` covers local setup on Windows, env vars, Vercel
  (root directory `web`), Cloudflare notes (DNS proxy, SSL Full Strict, WAF, rate limiting), and
  the live-switch next steps.
- The root `.gitattributes` gets `* text=auto eol=lf` (keeping the existing `mvnw`/`*.cmd` rules);
  the root `.gitignore` gets `node_modules/`, `.next/`, `.vercel/`, `web/.env*.local`.
- CI: a `web` job in the existing workflow (install, lint, typecheck, build), path-filtered to
  `web/**`.

## 13. Verification before calling it done

"Done" for this phase means a passing local build plus the checks below, on branch
`web-frontend`, ready for a PR. The owner said they'll put it on Vercel later; the web README
explains how (root directory `web`), and no Vercel project or deploy is part of this work.

- `npm run build` passes with zero type and lint errors; `npm run dev` and `npm run start` work in
  PowerShell.
- Visual check in the browser at 1440, 1024, 768, 390 and 320px for every page and all three
  languages: no horizontal scroll, no wrapped button labels, no overflowing headings.
- Booking happy path + each error code; cookie banner flows (accept / reject / customize /
  reopen / map gating); contact form success and validation; keyboard-only pass through nav,
  drawer, slider, FAQ, modals; reduced-motion pass.

## 14. Left to the builder

- Exact copy (within the structure above), event line-up, venue list and FAQ wording.
- Exact animation curves and timings, and the precise placements of 3D tickets beyond §6.3.
- Icon choices for dropdown items.
- Minor component APIs and file splits.

## 15. Owner's answers to the review questions

- **Operator and contact:** placeholders for now. Legal pages, footer and help desk use clearly
  marked `[operator name]`, `[operator email]` and `[address]` values from one config module
  (`web/content/site.ts`), and the form recipient comes from `CONTACT_TO`. The owner fills these in
  before the site goes public; the web README lists that as a launch blocker.
- **Backend features on `owasp-hardening`:** the owner will finish the ticketing app first
  (with regular test runs), and only then the website. So "Under the hood" describes the backend
  as it is on `master` once that work is merged. The builder re-reads the README and code at that
  point instead of relying on §3's list.
- **Node.js:** installed via winget (Node 24 LTS) with the owner's approval.
