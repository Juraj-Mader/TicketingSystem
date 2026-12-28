# Finishing the Ticketing System backend

Date: 2026-12-28 · Status: draft for approval

## 1. Intent

The owner wants the ticketing app "finished by all the steps remaining" before the website
(see `2026-12-28-perfora-web-design.md` on branch `web-frontend`) is built, with tests run
regularly along the way. The app is a portfolio project, so every change should also read well in
the code, README and commit history.

"All the steps remaining" = everything still open in the repo:

- the 8 unmerged commits on `owasp-hardening`, which the README doesn't describe yet;
- every item in the README's **Known trade-offs** that is a real gap (not a deliberate
  local-dev setting);
- one change the website needs: a public, read-only event catalogue.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Document and merge the hardening work.
2. **Database per service:** each service owns its own schema and DB user. No shared tables, no
   cross-service foreign keys.
3. **Service-to-service authentication:** booking and order call inventory with their own
   client-credentials tokens; inventory checks every token.
4. **Password login off** for the `ticketing-web` client (Authorization Code + PKCE only).
5. **Reliable bookings:** a booking is never reported as done before it is. A saved booking always
   reaches Kafka (Outbox). Tickets are subtracted exactly once even when messages are redelivered
   (idempotent reservation). The client can check a booking's status.
6. **Public event catalogue:** anyone may read events and venues through the gateway, with an
   IP-based rate limit. This is what lets the website show live events without sign-in.
7. **Production-ready knobs:** trace sampling set via env var (1.0 locally, lower in production).
8. Tests for every change, run regularly. README updated as each part lands.

**Non-goals**
- Payments, cancellations/refunds, seat maps, email sending.
- Hosting the backend publicly (decided later, with the website's live mode).
- Swapping core tech (Kafka stays, MySQL stays, Keycloak stays).

**Anti-goals**
- Breaking the local "one command" experience: `docker compose up -d --build` must still bring
  everything up from an empty state.
- Overselling under concurrency, or double-subtracting tickets on retries. The existing
  30-parallel-bookings test must keep passing, extended to the new flow.
- Secrets in the repo. All new secrets go in `.env` / `.env.example`.

## 3. Approaches considered (builder's picks; the owner handed over the how)

**Reliable booking → order flow**
1. **Transactional Outbox + idempotent consumer + idempotent reservation (chosen).** Booking
   saves the booking and an outbox row in one DB transaction; a relay publishes to Kafka.
   Order processes each booking once (dedup table) and reserves tickets with an idempotency key.
   Inventory records the reservation and lowers capacity in one transaction. Results flow back on a
   second topic. This is the standard microservice pattern and testable with Testcontainers.
2. Kafka transactions only (exactly-once processing): covers Kafka-to-Kafka, but not the DB write
   + publish in booking, nor the REST call to inventory. It solves the wrong half.
3. Make booking synchronous (booking calls inventory directly and drops Kafka): simplest, but it
   throws away the event-driven design the project exists to show.

**Database per service**
1. **One MySQL server, three schemas, three users with grants on their own schema only
   (chosen).** It keeps the local stack light and still enforces ownership (a service physically
   can't read another's tables).
2. Three MySQL containers: stronger isolation, but about 3× memory on a laptop already running
   Kafka, Keycloak and Grafana.

**Service-to-service auth**
1. **OAuth2 client credentials via Keycloak (chosen):** reuses the existing Keycloak and Spring
   Security setup, roles are visible in tokens, and it's easy to show in the README.
2. mTLS: strong, but needs a CA, certificates and rotation. Heavy for a local Compose setup.

## 4. Design

### 4.1 Part 1: finish and merge `owasp-hardening`
- README: document the 10-ticket cap, the 5-bookings-per-minute limit (429 `RATE_LIMITED` +
  `Retry-After`), Keycloak brute-force protection + password policy + login events, the
  Keycloak 26.8.4 / MySQL 8.4 upgrade, and the gateway security log. Add `RATE_LIMITED` to the
  error table and a roadmap line.
- Run the full test suite (`mvnw clean verify`, Testcontainers) and a Compose smoke test
  (stack up, token, list events, booking, 429 after 5).
- Push the branch and open a PR to `master`; merge on the owner's OK.

### 4.2 Part 2: database per service
- MySQL upgraded to `mysql:8.4` LTS (pinned patch) like `keycloak-db`. An init script
  `docker/mysql/init/01-schemas.sql` creates schemas `inventory`, `booking`, `orders` and users
  `inventory_svc`, `booking_svc`, `order_svc`, each with `ALL` on its own schema only. Passwords come
  from `.env`. Because the init script must read env vars, it's a small shell script
  (`01-schemas.sh`, run by the MySQL image), or the compose `command`. Builder's choice, but
  it must work on Docker Desktop for Windows (LF endings).
- Flyway in **each** service with its own history:
  - inventory: `venue`, `event` (+ sample data, + `reservation`, see 4.4).
  - booking: `customer` (+ demo customer linked to Keycloak), `booking`, `outbox_event`.
  - order: `orders` (renamed from the reserved word `order`), `processed_booking`, `outbox_event`.
  - Existing inventory migrations V3/V4/V6 (customer, order) move to the owning services as their
    own V1… scripts. Inventory gets a new migration that drops nothing (fresh schema); history
    files stay immutable.
- No foreign keys across services: `orders.customer_id` and `orders.event_id` are plain columns.
- Compose env and IDE run configs: per-service `DB_URL`/`DB_USERNAME`/`DB_PASSWORD`;
  `.env.example` gets `INVENTORY_DB_PASSWORD`, `BOOKING_DB_PASSWORD`, `ORDER_DB_PASSWORD`.
- **Breaking local data:** the old `ticketing` schema isn't migrated. The README says to run
  `docker compose down -v` once (dev data only).
- Tests: inventory's Testcontainers test adapts; booking and order get Testcontainers tests for
  their repositories/migrations.

### 4.3 Part 3: service-to-service auth, PKCE-only web client, public catalogue
- **Keycloak realm:**
  - New confidential clients `booking-service` and `order-service`: service accounts on,
    standard/direct flows off. Secrets via `${BOOKING_SERVICE_CLIENT_SECRET}` /
    `${ORDER_SERVICE_CLIENT_SECRET}` placeholders.
  - New realm role `service`, assigned to both service accounts.
  - An audience mapper so their tokens carry `aud: inventory-service`.
  - `ticketing-web`: `directAccessGrantsEnabled: false`; OAuth 2.0 Device Authorization Grant
    enabled (for the dev script).
- **inventory-service** becomes a resource server: issuer check, audiences
  `ticketing-api` (user/admin tokens forwarded by the gateway) or `inventory-service`, and the
  same role converter + `Role` enum (gains `SERVICE`). Rules:
  - `GET /api/v1/inventory/**`: public (catalogue).
  - `POST /api/v1/inventory/event/{id}/reservations`: `service` only.
  - `PUT /api/v1/inventory/event/{id}/capacity/{n}`: `admin` (kept for the back office).
  - `PUT /api/v1/inventory/venue/{id}/capacity/{n}`: `admin`.
  - Everything else denied.
- **booking/order:** `spring-boot-starter-oauth2-client` with a `client_credentials` registration
  (token URI from config), and `RestClient` with `OAuth2ClientHttpRequestInterceptor`, so tokens are
  fetched, cached and refreshed automatically.
- **Gateway:**
  - `GET /api/v1/inventory/**` becomes `permitAll`, plus a per-IP Bucket4j limit (default 60/min,
    configurable; key = client IP; a trusted `X-Forwarded-For` only when configured) returning the
    same 429 ProblemDetail.
  - `GET /api/v1/booking/**` gets the `user` role (status lookup, 4.4).
  - The reservation endpoint is **never** routed by the gateway (internal only): the gateway route
    for inventory excludes `/reservations`, and the default deny covers it.
- **Dev script** `scripts/dev-tokens.ps1`:
  - user token via the device flow: it prints a URL + code, the owner logs in in the browser, and
    the script polls;
  - admin token unchanged (client credentials);
  - new helper `Get-ServiceToken booking-service` for testing inventory directly.
- Tests: gateway security tests for the new rules (anonymous GET 200, anonymous booking 401,
  IP limit 429); inventory security tests (service token can reserve, user token can't, no token
  can GET); booking/order client tests with a mocked token endpoint (`MockRestServiceServer` or
  WireMock).

### 4.4 Part 4: reliable bookings
**Booking service**
- `POST /api/v1/booking`:
  1. Customer from JWT.
  2. Inventory pre-check (fast fail `NOT_ENOUGH_TICKETS` / `EVENT_NOT_FOUND`, as now).
  3. In **one transaction**: insert `booking` (`id` UUID, `customer_id`, `event_id`, `ticket_count`,
     `total_price`, `status=PENDING`, `reason` null, `created_at`, `updated_at`) and an `outbox_event`
     (`id`, `aggregate_id`=booking id, `type=BookingRequested`, `payload` JSON, `created_at`,
     `published_at` null).
  4. Answer **202 Accepted**, `Location: /api/v1/booking/{id}`, body
     `{ bookingId, status: "PENDING", eventId, ticketCount, totalPrice }`.
- **Outbox relay:** `@Scheduled` (fixed delay ~500 ms, configurable) loads a batch of unpublished rows
  with `SELECT … FOR UPDATE SKIP LOCKED`, sends each to `booking-events` (key = booking id), waits
  for the broker ack, and sets `published_at`. At-least-once by design; consumers are idempotent.
  Published rows older than 7 days are deleted by the same job.
- Consumes `booking-results`: sets `status` to `CONFIRMED` or `REJECTED` + `reason` (`SOLD_OUT`,
  `EVENT_NOT_FOUND`). Idempotent (only `PENDING → final`; repeats are ignored).
- `GET /api/v1/booking/{id}`: returns the booking if it belongs to the caller (else 404
  `BOOKING_NOT_FOUND`, so ids can't be probed).
- New `ErrorCode`: `BOOKING_NOT_FOUND`.

**Order service**
- `@KafkaListener` on `booking-events`:
  1. If `processed_booking` has the id → re-emit the stored outcome via outbox and stop
     (idempotent).
  2. Call inventory `POST /event/{eventId}/reservations` `{ bookingId, tickets }` with its service
     token.
  3. In **one transaction**: insert `processed_booking` (`booking_id` PK, `outcome`); if confirmed,
     insert `orders` row (`booking_id` UNIQUE); insert `outbox_event` `BookingResult`
     `{ bookingId, status, reason }`.
  4. Inventory 409 → `REJECTED/SOLD_OUT`; 404 → `REJECTED/EVENT_NOT_FOUND`; 5xx / timeout → throw,
     so Kafka retries.
- **Error handling:** `DefaultErrorHandler` with exponential backoff (e.g. 1 s → 30 s, 6 attempts),
  then the dead-letter topic `booking-events.DLT`. A poison message never blocks the partition
  forever.
- Its own outbox relay → `booking-results`. Shared relay code is duplicated per service rather than
  a shared library: the services stay independent, and it's small.

**Inventory service**
- New table `reservation` (`booking_id` PK, `event_id`, `tickets`, `created_at`).
- `POST /event/{eventId}/reservations`, in one transaction:
  - if a reservation for `bookingId` exists → 200 with it (no second decrement);
  - else run the atomic decrement (`left_capacity >= n`), insert the reservation, and return 201;
  - 0 rows updated → 409 `NOT_ENOUGH_TICKETS`.
- The old `PUT …/capacity/{n}` stays for admins but is no longer used by order-service.

**Tests**
- Unit tests for each service's new logic.
- Testcontainers (MySQL + Kafka) in booking (outbox row written in the same transaction;
  relay publishes and marks), order (redelivered event → one order, one reservation call
  outcome; 409 → REJECTED; 5xx → retried) and inventory (same `bookingId` twice → one decrement;
  30 parallel reservations never oversell).
- Compose end-to-end smoke script `scripts/smoke-test.ps1`: books, polls status until CONFIRMED,
  checks capacity dropped by exactly n, and checks a sold-out booking ends REJECTED.

### 4.5 Part 5: configuration and docs
- `management.tracing.sampling.probability=${TRACING_SAMPLING_PROBABILITY:1.0}` in all services.
- README rewritten where flows changed:
  - booking flow (now 202 + status, the Outbox, results topic, DLT);
  - services/ports/databases table;
  - access rules table (public catalogue, service role, internal-only reservation endpoint);
  - error table (`BOOKING_NOT_FOUND`, `RATE_LIMITED`);
  - auth section (device flow, service clients);
  - Known trade-offs: remove the solved ones; keep the honest remaining ones (single MySQL server,
    in-memory rate limits per gateway instance, eventual consistency with a PENDING window,
    no cancellations);
  - roadmap.
- Architecture diagram in the README updated (results topic, per-service schemas).

## 5. Working method

- Branches: Part 1 stays on `owasp-hardening`. Parts 2–5 go on new branches, each cut from the
  previous one (stacked): `db-per-service`, `service-auth`, `reliable-bookings`, `prod-config`.
  Small commits in the repo's existing style (past tense, one change each).
- **Tests run "time to time" as the owner asked:**
  - the affected module's tests after each meaningful change;
  - the full `mvnw clean verify` at the end of every part;
  - the Compose smoke test at the end of Parts 1, 3 and 4.
  - A part isn't done until all of these pass.
- Pushing branches and opening PRs to GitHub happen only with the owner's OK. Merging also needs
  the owner's OK, per PR.
- CI (`.github/workflows/ci.yml`) keeps running `mvnw -B clean verify`; nothing extra needed beyond
  Docker on the runner (already used by Testcontainers).

## 6. Breaking changes (intended)

- `POST /api/v1/booking` returns **202** with `bookingId` + `status` instead of 200 with `userId`.
  The website design (§9 there) will mirror the new shape.
- Local data reset once (`docker compose down -v`) because of the schema split.
- `scripts/dev-tokens.ps1` user login becomes a device-flow login in the browser.

## 7. Left to the builder

- Exact names of config keys, batch sizes, backoff numbers within the ranges above.
- Whether the MySQL init is a `.sh` or a compose `command`.
- Package layout inside each service for outbox/relay classes.
- Optional, only if cheap: drop the unused `kafka-schema-registry` container, and move Kafka to
  KRaft mode (no ZooKeeper). Not required for "finished"; noted as follow-ups if skipped.

## 8. Review round: builder's calls (these override the sections above where they differ)

1. **Unattended user tokens for tests.** No device flow. The realm gets one extra **confidential**
   client, `ticketing-e2e`: direct access grants on, secret `${TICKETING_E2E_CLIENT_SECRET}` from
   `.env`, audience `ticketing-api`, standard flow off. `scripts/dev-tokens.ps1` and
   `scripts/smoke-test.ps1` use it with `demo-user`. `ticketing-web` (the public browser client)
   gets password login turned off as planned, which closes the actual risk (password login on a
   public client with no secret). The README marks `ticketing-e2e` as dev/test only, to delete in
   any shared environment.
2. **Flyway history is rewritten per service.** Local data is reset anyway (`down -v`) and the
   only deployments are local/CI, so each service starts with a clean `V1__…`: inventory = venue,
   event, reservation + sample data; booking = customer (+ demo customer linked to Keycloak),
   booking, outbox_event; order = orders, processed_booking, outbox_event. The README notes the
   reset. This replaces "history files stay immutable" in §4.2.
3. **No booking stays PENDING because of a dead letter.** Order-service classifies errors:
   - *transient* (inventory 5xx, timeout, connection refused): retried with backoff capped at
     30 s, **without** an attempt limit. The partition waits while inventory is down; the
     booking correctly shows PENDING during the outage and resolves when inventory is back.
     Reservations are idempotent, so the retries are safe.
   - *non-retryable* (deserialization failure, validation error): to `booking-events.DLT`. If the
     message still has a readable `bookingId`, a `BookingResult` `REJECTED/INVALID_REQUEST` is
     emitted, so that booking resolves too.
   - The booking-side status stays `PENDING | CONFIRMED | REJECTED`; reasons are `SOLD_OUT`,
     `EVENT_NOT_FOUND`, `INVALID_REQUEST`.
4. **Rate limits by method.** The 5-per-minute per-user bucket applies to `POST /api/v1/booking`
   only, which is what Part 1 documents (today only POST exists, so behaviour doesn't change).
   `GET /api/v1/booking/**` gets its own per-user bucket of 60 per minute.
5. **Only order-service gets a service client.** Booking's pre-check reads the public catalogue
   without a token, so the `booking-service` Keycloak client is dropped. Order-service is the only
   caller of the protected reservation endpoint, with client `order-service` + role `service`.
6. **What the website needs from the backend** (the owner wants the site functional for their
   portfolio):
   - Inventory's sample data becomes the real catalogue the website shows: about 12 invented events
     at real SK/CZ venues. Event 1 stays at Tehelné pole, renamed to an invented title, because the
     website's own data uses invented events.
   - Event gains `starts_at` (timestamp) and `category` (`CONCERT | SPORT | THEATRE | FESTIVAL`);
     venue gains `city` and `country`. Responses include them.
   - Booking gains `GET /api/v1/booking`, the caller's bookings (newest first, paged), for
     "My tickets".
   - The website's sample data will be generated from the same list, so ids and names match in
     both modes.
