# Perfora Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Perfora website in `web/`: a trilingual (SK/CZ/EN) ticket shop on sample data that behaves like the real backend, plus an "Under the hood" showcase of the Java system, ready to deploy on Vercel.

**Architecture:** Next.js App Router with a `[locale]` segment (next-intl), statically generated pages, Tailwind v4 tokens from the design, `motion` for scroll-linked animation. All data goes through one `TicketingApi` interface: `mockApi` (browser, localStorage) now, a server-only `httpApi` for the gateway later, chosen by `NEXT_PUBLIC_DATA_MODE`.

**Tech Stack:** Next.js (latest), React, TypeScript strict, Tailwind CSS v4, motion, next-intl, embla-carousel-react, zod, lucide-react, react-icons, @vercel/analytics, resend, Cloudflare Turnstile, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-perfora-web-design.md` (with the template `2026-12-28-perfora-web-template.md`), and §8.6 of `docs/superpowers/specs/2026-12-28-finish-backend-design.md` for what the backend now provides.

## Global Constraints

- Palette "Birch & Pine" exactly: paper `#F3EFE6`, surface `#FBF9F4`, sage `#DCE6D7`, forest `#1E3A2B`, stamp `#C4583A`, stamp-ink `#A9462B`, ink `#18221C`, muted `#55635A`, line `#D5D2C7`, grid `#C9C5B8`. No new hues; `stamp` never carries small text.
- Fonts: Martian Mono (display, labels) + IBM Plex Sans (body 17px, line-height 1.6), `latin` + `latin-ext`, via `next/font/google`.
- One container: `.site-container` = `max-w-[1360px] mx-auto w-full px-4 sm:px-6 lg:px-8`; header and footer are fullwidth with the same padding.
- Buttons Soft Rounded (radius ~10px), sweep + label slide-up + arrow shift, `active:scale-[0.98]`, `whitespace-nowrap`, stack at ≤370px.
- Locales `sk`, `cs`, `en`; switcher labels `SK`, `CZ`, `EN`; `/` negotiates, fallback `en`. All copy written natively in all three languages.
- Scroll-linked bidirectional motion (`useScroll` offset `["start end","end start"]` → `useTransform` → `useSpring`); never fire-once; `prefers-reduced-motion` turns transforms off.
- Data mirrors the backend exactly (from this branch's code):
  - Event: `{ eventId, event, category: CONCERT|SPORT|THEATRE|FESTIVAL, startsAt (local ISO), capacity, venue { id, name, address, city, country, totalCapacity }, ticketPrice }`.
  - `POST /api/v1/booking` `{ eventId, ticketCount }` (1–10) → **202** `BookingResponse { bookingId, status: PENDING|CONFIRMED|REJECTED, reason: SOLD_OUT|EVENT_NOT_FOUND|INVALID_REQUEST|null, eventId, ticketCount, totalPrice, createdAt }`.
  - `GET /api/v1/booking/{id}` (404 `BOOKING_NOT_FOUND`), `GET /api/v1/booking?page&size` → `BookingPage { items, page, size, totalItems, totalPages }`, newest first, size ≤ 50.
  - Errors: ProblemDetail with `code` from `VALIDATION_FAILED, EVENT_NOT_FOUND, VENUE_NOT_FOUND, CUSTOMER_NOT_FOUND, BOOKING_NOT_FOUND, NOT_ENOUGH_TICKETS, CAPACITY_CONFLICT, INVENTORY_UNAVAILABLE, RATE_LIMITED`.
  - Limits: 5 booking POSTs per rolling minute (429 `RATE_LIMITED` + retry seconds); the catalogue is public.
- Sample catalogue = the 12 events and 11 venues in inventory's migrations (same ids, names, dates, prices, capacities).
- No real credentials: demo sign-in is one button ("Continue as demo customer"), no password field.
- Scripts run in Windows PowerShell and on Linux; LF line endings in `web/`.

## Review Focus

1. **Bookings that race the rate limit or sell-out in mock mode:** the 6th booking within a minute answers 429 with seconds to wait; a booking for more tickets than are left answers `NOT_ENOUGH_TICKETS` up front, and one that loses the last tickets while PENDING settles `REJECTED/SOLD_OUT`. Task 2 tests pin these.
2. **A reload while a booking is PENDING:** the booking stays in My tickets and still settles (state is in localStorage, settling is computed from time, not from a timer that died). Task 2 pins it.
3. **320px with the longest language:** no horizontal scroll, no wrapped button labels, no overflowing headings on any page. Task 8's browser pass checks it.
4. **Consent:** no analytics script and no map iframe before consent; rejecting keeps them off after reload; the footer button reopens the modal. Task 7 tests the consent store, Task 8 checks the DOM.
5. **Contact form abuse:** invalid or honeypot-filled submissions are rejected server-side, and the route never echoes input into HTML. Task 7 tests the route's validation.

---

### Task 1: Scaffold, design tokens, i18n

**Files:** create `web/` (Next.js app), `web/app/[locale]/layout.tsx`, `web/app/globals.css`, `web/i18n/{routing,request}.ts`, `web/middleware.ts` (or `proxy.ts`, whichever the installed Next uses), `web/messages/{sk,cs,en}.json`, `web/app/icon.svg`; modify root `.gitattributes`, `.gitignore`.

- [ ] Create the app with the latest `create-next-app` (TypeScript, Tailwind, App Router, ESLint, no `src/`), install the stack's packages and Vitest.
- [ ] Tokens in `@theme`, fonts, `.site-container`, base typography (h1 `clamp(1.75rem,5.2vw,4rem)`, h2 `clamp(1.5rem,3.8vw,2.75rem)`), favicon (forest notched square + stamp dot).
- [ ] next-intl routing for `sk|cs|en`, locale negotiation on `/`, `generateStaticParams`, `<html lang>`.
- [ ] Scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`.
- [ ] Run `npm run build`, `npm run typecheck`, `npm run lint`. Expected: all pass.
- [ ] Commit.

### Task 2: Data layer (test-first)

**Files:** `web/lib/api/{types,client,mock,http}.ts`, `web/content/catalogue.ts`, `web/content/events.ts`, tests `web/lib/api/mock.test.ts`.

**Interfaces — Produces:**
- `interface TicketingApi { listEvents(): Promise<EventInventory[]>; getEvent(id: number): Promise<EventInventory>; createBooking(req: BookingRequest): Promise<BookingResponse>; getBooking(id: string): Promise<BookingResponse>; listBookings(page?: number, size?: number): Promise<BookingPage> }`, errors thrown as `ApiError { status, problem: ProblemDetail, retryAfterSeconds? }`.
- `createMockApi(storage: Storage, now: () => number): TicketingApi`; `getApi()` picks mock or live.
- `EventView` = `EventInventory` + site content (description, program, tint) per locale.

- [ ] Write failing tests:
  - `createBooking_valid_returnsPending202Shape` (status PENDING, reason null, totalPrice = price × count, createdAt set)
  - `createBooking_zeroOrElevenTickets_validationFailed`
  - `createBooking_moreThanLeft_notEnoughTickets`
  - `createBooking_unknownEvent_eventNotFound`
  - `sixthBookingWithinAMinute_rateLimited_withRetrySeconds`, `bookingAfterTheMinute_allowedAgain`
  - `getBooking_afterSettleDelay_confirmed_andSeatsTaken`
  - `getBooking_lastTicketsTakenMeanwhile_rejectedSoldOut`
  - `getBooking_survivesNewApiInstance` (reload: same storage, later clock → settled)
  - `getBooking_unknownId_bookingNotFound`
  - `listBookings_newestFirst_sizeCappedAt50`
- [ ] Run `npm test`. Expected: FAIL (no implementation).
- [ ] Implement types, catalogue (from inventory's migrations), mock (settle ~1.5 s after creation, computed on read), http client (`server-only`), `getApi()`.
- [ ] Run `npm test`. Expected: PASS. Commit.

### Task 3: Layout, UI kit, motion primitives

**Files:** `web/components/{layout,ui,tickets,motion}/…`.

- [ ] `Button` (primary/secondary, link or button), `Ticket3D` (CSS ticket, stub notches, barcode, tilt props, `aria-hidden`), `ScrollReveal`, `ParallaxLayer`, `Perforation`, `SocialIcons`, `LanguageSwitcher`.
- [ ] Header: demo strip (dismissible per session), sticky transparent→solid, hide on scroll down, sage pill nav, dropdowns (Events ▾, Under the hood ▾), My tickets badge, mobile printer-feed drawer with focus trap.
- [ ] Footer: brand block, 4 columns incl. Cookie settings button, social icons, PERFORA watermark, peeking ticket, bottom bar.
- [ ] `npm run build` passes; commit.

### Task 4: Home page

- [ ] Hero, This week rail, The promise, How booking works (sticky steps, PENDING → CONFIRMED in the ticket), Venues ledger (`#venues`), Reviews (Embla, small), FAQ (7), Help desk (form UI posting to `/api/contact`).
- [ ] Copy in SK/CZ/EN in `web/content/home/*`. Build passes; commit.

### Task 5: Events, event detail, booking flow

- [ ] `/events` with city/category/date filters (query params from the nav dropdown) and layout animation.
- [ ] `/events/[id]`: details, seats meter, description/program, ticket count 1–10, demo sign-in modal, Book → PENDING ticket that settles (polls `getBooking`), friendly messages per error code, consent-gated OSM map.
- [ ] Build passes; commit.

### Task 6: My tickets, Under the hood

- [ ] `/my-tickets`: `listBookings` with statuses (pending shimmer, confirmed ticket, rejected with reason), Reset demo.
- [ ] `/under-the-hood`: intro, architecture diagram drawing on scroll (gateway, inventory, booking, order, Kafka topics incl. results + DLT, MySQL schemas, Keycloak), the 8-step booking flow and "when something fails", security layers, error table, tech stack, trade-offs, GitHub link. Content mirrors this branch's README.
- [ ] Build passes; commit.

### Task 7: Consent, contact API, legal, SEO, security headers (test-first where logic)

- [ ] Failing tests: `consent_defaultsToNecessaryOnly`, `consent_rejectPersists`, `consent_versionBumpAsksAgain`; `contact_validPayload_ok`, `contact_honeypotFilled_rejected`, `contact_invalidEmail_400`, `contact_rateLimitedPerIp`.
- [ ] Implement consent store + banner + modal + analytics/map gating; `/api/contact` (zod, honeypot, Turnstile with test keys, per-IP limit, Resend or simulated); privacy/cookies/terms pages with placeholders from `web/content/site.ts`; 404 with torn ticket; metadata, hreflang, sitemap, robots, JSON-LD (Organization, WebSite, FAQPage, BreadcrumbList; no Event), OG image; headers + CSP in `next.config.ts`.
- [ ] `npm test` and build pass; commit.

### Task 8: CI, docs, verification

- [ ] CI `web` job (path-filtered `web/**`: install, lint, typecheck, test, build); `web/README.md` (Windows setup, env vars, Vercel root `web`, Cloudflare notes, live-mode next steps, launch blockers); `.env.example`; root README link.
- [ ] Browser pass at 1440/1024/768/390/320 in all three languages on every page; booking happy path + each error; cookie flows; keyboard pass; reduced motion.
- [ ] Commit.
