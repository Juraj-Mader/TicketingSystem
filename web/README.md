# Perfora website

The website for the [ticketing backend](../README.md), live at
[perfora-tau.vercel.app](https://perfora-tau.vercel.app). Next.js, React, TypeScript and Tailwind,
in Slovak, Czech and English. The shop is made up and no real tickets are sold.

The website was built with Claude (an AI assistant). A big part of the backend I wrote myself while
learning; [the main README](../README.md#what-i-built-and-where-i-used-ai) says which parts.

## Running it

You need Node.js 22 or newer.

```bash
cd web
npm install
npm run dev
```

Then open http://localhost:3000. `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`
do what you'd expect, and CI runs all four.

## Sample data

By default the site doesn't need the backend. `lib/api/mock.ts` imitates it in the browser, with the
same responses, errors and limits, and keeps bookings in `localStorage`.

With `NEXT_PUBLIC_DATA_MODE=live` it calls the real gateway instead. Events work that way, but booking
still needs a Keycloak login on the site, its callback URL in the realm and CORS on the gateway.

## Settings

Everything is optional locally. See [`.env.example`](.env.example) for the full list. In production:

- `NEXT_PUBLIC_SITE_URL` is the site's address, used in links and the sitemap.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are required for the contact form. Without
  them it refuses every message, because nobody checked for bots. Set them before building.
- `RESEND_API_KEY` and `CONTACT_TO` deliver the contact form. Without them, messages aren't sent anywhere.

The contact form's limit (5 messages per 15 minutes) is kept in memory, so a restart clears it.

On Vercel, set the root directory to `web`.

## Where things are

- `app/` has the pages and the contact form's API
- `content/` has the longer texts and events, `messages/` the short interface texts
- `lib/` has the API clients, filters, cookie consent and security headers

English defines the texts, and the build fails if a translation is missing one.
