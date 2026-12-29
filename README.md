# Ticketing System

![CI](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/ci.yml/badge.svg)
![Web](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/web.yml/badge.svg)

Backend for booking event tickets, split into Spring Boot microservices. I built it to practice
service-to-service communication with REST and Kafka, securing an API gateway with Keycloak, testing
with Testcontainers, and running the whole system with Docker Compose.

The website that goes with it, a ticket shop in Slovak, Czech and English with an "Under the hood"
page about this backend, is in [`web/`](web/README.md). It runs on its own with sample data.

## How it works

1. The client sends a booking request to the API gateway.
2. The gateway checks the JWT (signature, issuer, audience, roles) and forwards the request to the booking service.
3. The booking service checks the token again, finds the customer linked to the token's user and asks
   the inventory service if there are enough tickets (a quick early "no", not a promise).
4. It saves the booking as `PENDING` together with a `BookingRequested` row in its outbox table, in one
   transaction, and answers **202 Accepted** with the booking id and a `Location` header.
5. A relay in the booking service publishes outbox rows to the `booking-events` Kafka topic
   (key = booking id), so a saved booking is never lost even if Kafka is down for a while.
6. The order service consumes the event and reserves the tickets in inventory. The reservation is
   keyed by the booking id, so a booking delivered twice never takes tickets twice.
7. It records the answer once per booking (with the order, if confirmed) and writes a `BookingResult`
   to its own outbox, which goes to the `booking-results` topic.
8. The booking service reads the result and moves the booking from `PENDING` to `CONFIRMED` or
   `REJECTED` (with a reason: `SOLD_OUT`, `EVENT_NOT_FOUND`, `INVALID_REQUEST`). The client sees it
   with `GET /api/v1/booking/{id}`, usually within a second.

```
Client --> API Gateway :8090   (the only public entry point)
               |
       +-------+--------+
       v                v
    booking ------> inventory  <-- reserve (once per booking id)
     |    ^             ^
     |    |             | REST
     |    +-----+       |
     v          |       |
  booking-events    booking-results     (Kafka, both written through an outbox)
     |          ^       |
     v          |       |
     order -----+-------+
       |
       +--> booking-events.DLT   (events that can't be processed)

MySQL :3306, one schema and one user per service:
  inventory  (inventory_svc)  venues, events, capacity, reservations
  booking    (booking_svc)    customers, bookings, outbox
  orders     (order_svc)      orders, processed bookings, outbox
```

### When something fails

| What fails                          | What happens                                                                      |
|-------------------------------------|-----------------------------------------------------------------------------------|
| Kafka is down                       | bookings are still saved (`PENDING`); the outbox relay sends them once Kafka is back |
| inventory or the orders database is down, or order-service's token is refused | order-service retries the booking with a growing pause (1 s … 30 s) until it works; the booking stays `PENDING` |
| a booking event can't be read or misses a field | it goes to `booking-events.DLT` right away, and its booking (if it has an id) becomes `REJECTED` / `INVALID_REQUEST` |
| anything unexpected                 | 6 attempts (1 s, 2 s, 4 s, 8 s, 16 s apart), then the dead-letter topic as above |
| a message is delivered twice        | inventory, order-service and booking-service all key by booking id, so nothing happens twice |

Each service owns its data: its database user can only reach its own schema, and there are no
foreign keys between schemas. Services share data only through REST calls and Kafka events.

## Services

| Service           | Port            | Database schema | Description                                                         |
|-------------------|-----------------|-----------------|---------------------------------------------------------------------|
| apigateway        | 8090 (public)   | none            | routing, JWT checks, role-based access, circuit breaker, Swagger UI |
| inventory-service | 8080 (internal) | `inventory`     | venues, events and remaining capacity                               |
| booking-service   | 8081 (internal) | `booking`       | takes the customer from the JWT, saves bookings with their status, outbox to Kafka |
| order-service     | 8082 (internal) | `orders`        | reserves tickets once per booking, saves orders, sends results back |

In Docker, only the gateway is reachable from outside. The services talk to each other on
Docker's internal network.

## Tech stack

- Java 21, Spring Boot 4, Maven (multi-module)
- Spring Cloud Gateway (Server MVC), Resilience4j
- Spring Data JPA, MySQL 8.4, Flyway
- Spring Kafka
- OpenTelemetry, Grafana LGTM (Grafana, Tempo, Prometheus)
- Spring Security OAuth2 Resource Server, Keycloak 26.8.4 (with its own MySQL 8.4 database)
- Bucket4j with Caffeine (rate limiting at the gateway)
- Bean Validation, `ProblemDetail` error responses
- springdoc-openapi (Swagger UI)
- JUnit 5, Mockito, AssertJ, Spring MockMvc, Testcontainers
- Docker, Docker Compose, GitHub Actions
- Lombok

## Features

| Feature                  | How                                                                        |
|--------------------------|----------------------------------------------------------------------------|
| Single entry point       | only the gateway is reachable from outside; services run on Docker's internal network |
| Security                 | JWT from Keycloak checked at the gateway and again in booking and inventory (issuer, audience); roles via a Role enum; default deny; order-service calls inventory with its own client-credentials token |
| Reliable bookings        | outbox in booking and order, idempotent reservations, PENDING → CONFIRMED or REJECTED, dead-letter topic |
| No overbooking           | capacity is lowered with one atomic SQL update (`left_capacity >= n`), once per booking id |
| Fault tolerance          | circuit breaker on the booking route with a fallback response              |
| Clear error responses    | `ProblemDetail` JSON with a stable `code` from an `ErrorCode` enum         |
| Request validation       | `@Valid` with `@NotNull` and `@Positive` on the booking request            |
| Ticket limit             | at most 10 tickets per booking (`@Max` on the booking request)             |
| Rate limiting            | at the gateway (Bucket4j): 5 bookings and 60 booking reads per user per minute, 60 catalogue requests per IP per minute; 429 `ProblemDetail` with `Retry-After` |
| Login protection         | Keycloak temporarily locks an account after 5 failed logins (1 minute, growing up to 15), or for 1 minute after two failed logins less than a second apart (brute-force protection); passwords need 12+ characters and must differ from the username; login and admin events are recorded |
| Security log             | every 401 and 403 at the gateway is logged to the `SECURITY` logger with user, method, path and IP; line breaks are stripped so nobody can fake log lines |
| Database per service     | one schema and one MySQL user per service; each user can only reach its own schema |
| Database migrations      | each service's Flyway creates its own tables and sample data on startup    |
| API documentation        | Swagger UI per service and aggregated in the gateway                       |
| Automated tests and CI   | unit, controller and Testcontainers tests run on every push                |
| Distributed tracing      | OpenTelemetry traces in Grafana Tempo, sample rate set by `TRACING_SAMPLING_PROBABILITY` |
| Health checks            | readiness checks incl. database; Compose starts services in order          |
| Hardened containers      | non-root user, pinned image versions, credentials only in `.env`           |

## Running locally

You need JDK 21 and Docker Desktop.

### Configuration (do this first)

Passwords and the Keycloak client secrets are not stored in the repository. Copy the template
once; its demo values work as they are:

```bash
cp .env.example .env
```

On Windows PowerShell: `Copy-Item .env.example .env`

For anything other than local testing, replace every `change-me` value in `.env` with a strong
one. `.env` is in `.gitignore`, so it is never committed.

`INVENTORY_DB_PASSWORD`, `BOOKING_DB_PASSWORD` and `ORDER_DB_PASSWORD` are the passwords of the
three service users (`inventory_svc`, `booking_svc`, `order_svc`). Avoid `$` in `.env` values, because
Compose reads it as the start of a variable. They are applied only when MySQL starts with an empty
volume, so changing them later means resetting the MySQL data (see below).

`ORDER_SERVICE_CLIENT_SECRET` is order-service's own Keycloak secret (it uses it to call
inventory) and `TICKETING_E2E_CLIENT_SECRET` belongs to the scripts-only login client (see
[Who can log in](#who-can-log-in)). Like the passwords, Keycloak reads them only when it imports
the realm.

`DEMO_USER_PASSWORD` must be at least 12 characters and differ from the username, because the
realm has a password policy. Otherwise the realm import fails and Keycloak has no
`ticketing-security-realm`.

`TRACING_SAMPLING_PROBABILITY` is optional: the share of requests that are traced, from `0.0` to
`1.0`. It defaults to `1.0` (every request), which suits local work; in production something like
`0.1` keeps the trace storage small. Outside Docker, set it as an environment variable.

### Upgrading from an older checkout

Keycloak imports the realm file only on its very first start. If your Keycloak data was created
before the service-to-service clients (`order-service`, `ticketing-e2e`) or earlier hardening,
start it fresh once. First make sure your `.env` has every line from `.env.example` (including
`ORDER_SERVICE_CLIENT_SECRET` and `TICKETING_E2E_CLIENT_SECRET`) and that `DEMO_USER_PASSWORD` has
at least 12 characters (older `.env` files used `change-me`), then:

```powershell
docker compose down
Remove-Item -Recurse -Force volume-data\mysql_keycloak_data
docker compose up -d
```

This deletes only local Keycloak data (users, sessions); the realm file recreates it.
`scripts/smoke-test.ps1` (see [Tests](#tests)) tells you when this is needed.

**Database per service.** Older checkouts kept every table in one `ticketing` database. MySQL
creates the new schemas and users only when it starts with an empty volume, so reset the main
MySQL data once. Add the three `*_DB_PASSWORD` lines from `.env.example` to your `.env` first, then:

```powershell
docker compose down -v
docker compose up -d --build
```

`-v` deletes the MySQL volumes (`db-data`, `db-logs`): the local venues, events, customers and
orders. Flyway recreates the sample data. Keycloak's data is a folder (`volume-data/`), not a
volume, so it stays. The smoke test's first check fails until this is done.

### Option 1: services in the IDE

Start only the infrastructure (MySQL, ZooKeeper, Kafka, Kafka UI, Schema Registry, Keycloak with
its own MySQL database, Grafana LGTM):

```bash
docker compose up -d mysql zookeeper kafka-broker kafka-ui kafka-schema-registry keycloak-db keycloak lgtm
```

Wait until Keycloak has started and imported the realm:

```bash
docker compose logs -f keycloak
```

Then start the services from the IDE in this order:

1. inventory-service
2. booking-service
3. order-service
4. apigateway

Each service's Flyway creates its own tables and sample data on startup. The services read the
database login from environment variables; set these in the run configurations:

| Run configuration | Environment variables                                              |
|-------------------|--------------------------------------------------------------------|
| inventory-service | `DB_USERNAME=inventory_svc;DB_PASSWORD=<INVENTORY_DB_PASSWORD from .env>` |
| booking-service   | `DB_USERNAME=booking_svc;DB_PASSWORD=<BOOKING_DB_PASSWORD from .env>`     |
| order-service     | `DB_USERNAME=order_svc;DB_PASSWORD=<ORDER_DB_PASSWORD from .env>;ORDER_SERVICE_CLIENT_SECRET=<from .env>` |

order-service needs its client secret to get a token for inventory. Without it, Keycloak refuses
the token request: the order is logged as an error and retried (see below) until the secret is
set, never marked sold out.

### Sample data

Flyway inserts this data, so you can book tickets right away:

| Schema    | Data                                                                          |
|-----------|-------------------------------------------------------------------------------|
| inventory | 11 real venues in Slovakia and Czechia and 12 invented events in 2027 (concerts, sport, theatre, festivals) |
| inventory | event 1: Northbound Echoes at Tehelné pole, Bratislava: 22,000 tickets, 99.99 per ticket |
| booking   | customer 1: Jozko Mrkvicka, linked to the Keycloak user `demo-user`           |
| orders    | empty until the first booking                                                 |

The venues are real places; the events, dates and prices are made up for the demo.

### Option 2: everything in Docker

Builds the four services from source and starts them together with the infrastructure:

```bash
docker compose up -d --build
```

The first build takes a few minutes. Stop the services in the IDE first.

Only the gateway (8090) is published. To reach the services directly while debugging:

```bash
docker compose -f docker-compose.yml -f docker-compose.debug-ports.yml up -d
```

## Authentication

Booking needs a bearer token from Keycloak. The event catalogue (`GET /api/v1/inventory/**`),
Swagger UI, the API docs and the health probes are public, so a website can show events before
anyone signs in.

- Keycloak admin console: http://localhost:8091 (user `admin`, password `KEYCLOAK_ADMIN_PASSWORD` from `.env`)
- Realm: `ticketing-security-realm`

### Who can log in

| Login                 | Who                               | Role      | Client                                                    |
|-----------------------|-----------------------------------|-----------|-----------------------------------------------------------|
| `demo-user`           | a customer (linked to customer 1) | `user`    | `ticketing-web` (public, PKCE only, for browsers)         |
| `demo-user`           | the same customer, from scripts   | `user`    | `ticketing-e2e` (confidential, password login, dev and tests only: delete it in any shared environment) |
| `ticketing-client-id` | a machine, e.g. a back-office job | `admin`   | itself (client credentials + secret)                      |
| `order-service`       | the order service                 | `service` | itself (client credentials + secret, audience `inventory-service`) |

Passwords and secrets are in `.env` (`DEMO_USER_PASSWORD`, `TICKETING_CLIENT_SECRET`,
`TICKETING_E2E_CLIENT_SECRET`, `ORDER_SERVICE_CLIENT_SECRET`). `ticketing-web` accepts only
Authorization Code with PKCE: no password login, so a web page never handles the password itself.

### Access rules (checked by the gateway)

| Request                                | Allowed for                     | Limit                  |
|----------------------------------------|---------------------------------|------------------------|
| `GET /api/v1/inventory/**`             | everyone, without a token       | 60 per minute per IP   |
| `POST /api/v1/booking`                 | `user`                          | 5 per minute per user  |
| `GET /api/v1/booking`, `GET /api/v1/booking/{id}` | `user`               | 60 per minute per user |
| `PUT /api/v1/inventory/**`             | `admin`                         | none                   |
| any path with a `reservations` segment | nobody (internal, never routed) | -                      |
| anything else                          | nobody (403)                    | -                      |

Tokens must be issued by this realm (`iss`) and meant for this API (`aud: ticketing-api`).
A missing or invalid token returns 401; a valid token without the right role returns 403.

The limits refill gradually (5 per minute is one request every 12 seconds) and live in the
gateway's memory. Booking requests the booking service rejects (for example 400 or 409) also
count; requests stopped by the gateway itself (401, 403, 429) don't. Each limit has its own
bucket, so hitting the booking limit does not block reading your bookings. Over a limit the
gateway answers 429 with a `Retry-After` header and a `ProblemDetail` with code `RATE_LIMITED`.

The catalogue is counted per client IP. Behind a reverse proxy every request comes from the
proxy's IP, so set `ticketing.rate-limit.catalogue.trust-forwarded-for=true` there: the gateway
then counts the last `X-Forwarded-For` entry (the address the proxy saw). Leave it off when
clients reach the gateway directly, because anyone can send that header.

### Access rules inside the services

Inventory checks tokens itself too, so a request that skips the gateway is still checked:

| Request                                           | Allowed for         |
|---------------------------------------------------|---------------------|
| `GET /api/v1/inventory/**`                        | everyone            |
| `POST /api/v1/inventory/event/{id}/reservations`  | `service`           |
| `PUT /api/v1/inventory/event/{id}/capacity/{n}`   | `admin`             |
| `PUT /api/v1/inventory/venue/{id}/capacity/{n}`   | `admin`             |
| anything else                                     | nobody              |

It accepts tokens meant for `ticketing-api` (passed on by the gateway) and for
`inventory-service` (order-service's own). order-service gets its token with client
credentials, keeps it until it expires, and sends it with every reservation.

The reservation endpoint is internal (the gateway never routes it). It takes
`{"bookingId": "<uuid>", "tickets": 2}` and answers 201 for a new reservation, 200 with the same
reservation if that booking already has one (nothing is subtracted again), 404 for an unknown
event and 409 `NOT_ENOUGH_TICKETS` when sold out.

If the token is refused (401 or 403) or Keycloak cannot issue one, order-service treats it like an
outage and retries the booking with a growing pause until it works, because a person has to fix the
cause and the booking must not be lost (see [When something fails](#when-something-fails)).
Bookings behind it on the same partition wait meanwhile.

### Get a token in Postman

Authorization > OAuth 2.0 > Get New Access Token. As `demo-user`:

| Field                 | Value                                                                                 |
|-----------------------|---------------------------------------------------------------------------------------|
| Grant type            | Authorization Code (With PKCE)                                                        |
| Callback URL          | `https://oauth.pstmn.io/v1/callback` (tick "Authorize using browser")                 |
| Auth URL              | `http://localhost:8091/realms/ticketing-security-realm/protocol/openid-connect/auth`  |
| Access Token URL      | `http://localhost:8091/realms/ticketing-security-realm/protocol/openid-connect/token` |
| Client ID             | `ticketing-web`                                                                       |
| Code Challenge Method | SHA-256                                                                               |
| Scope                 | `openid`                                                                              |

Log in as `demo-user` with `DEMO_USER_PASSWORD` from `.env`. Postman's "Password Credentials"
grant does not work with `ticketing-web`; for that, use Client ID `ticketing-e2e` with Client
secret `TICKETING_E2E_CLIENT_SECRET`.

As the admin machine: Grant type `Client Credentials`, the same Access Token URL, Client ID
`ticketing-client-id` and Client secret `TICKETING_CLIENT_SECRET` from `.env`.

### Get tokens in PowerShell

```powershell
Set-ExecutionPolicy -Scope Process Bypass   # Windows blocks scripts by default; this allows them in this window only
. .\scripts\dev-tokens.ps1
```

Reads `.env`, stores fresh tokens in `$user` (demo-user, through `ticketing-e2e`) and `$admin`,
and adds three helpers: `Test-Api GET http://localhost:8090/api/v1/booking $user` prints the HTTP
status, `Show-Token $user` shows the token's issuer, audience and roles, and `Get-ServiceToken`
returns order-service's token (for calling inventory directly, e.g. on `http://localhost:8080`
when it runs in the IDE). Tokens expire after 5 minutes.

> Keycloak reads the realm file only on its first start and fills in the `${...}` values from
> `.env`. Its data lives in its own MySQL container, so it survives `docker compose down`. To change
> the secrets or passwords later, run `docker compose down`, delete `volume-data/mysql_keycloak_data`
> and start again.

## API

All requests go through the gateway on port 8090.

| Method | Endpoint                                         | Description                    | Role        |
|--------|--------------------------------------------------|--------------------------------|-------------|
| GET    | `/api/v1/inventory/events`                       | list all events                | user, admin |
| GET    | `/api/v1/inventory/event/{eventId}`              | one event with capacity, price | user, admin |
| GET    | `/api/v1/inventory/venue/{venueId}`              | venue details                  | user, admin |
| PUT    | `/api/v1/inventory/event/{eventId}/capacity/{n}` | lower the capacity by n        | admin       |
| PUT    | `/api/v1/inventory/venue/{venueId}/capacity/{n}` | set the venue capacity to n    | admin       |
| POST   | `/api/v1/booking`                                | create a booking (202, `PENDING`) | user     |
| GET    | `/api/v1/booking/{bookingId}`                    | one of my bookings with its status | user    |
| GET    | `/api/v1/booking?page=0&size=20`                 | my bookings, newest first (size at most 50) | user |

Example booking request:

```json
{
  "eventId": 1,
  "ticketCount": 2
}
```

There is no `userId`: the booking service takes the customer from the token. The answer is
`202 Accepted` with `Location: /api/v1/booking/{bookingId}`:

```json
{
  "bookingId": "0b6f6f62-4f7e-4c3a-9d0e-3c5b9a1d2e11",
  "status": "PENDING",
  "reason": null,
  "eventId": 1,
  "ticketCount": 2,
  "totalPrice": 199.98,
  "createdAt": "2026-12-28T20:15:03.123456Z"
}
```

Poll the `Location` until `status` is `CONFIRMED` or `REJECTED` (then `reason` says why). The list
answers `{"items": [...], "page": 0, "size": 20, "totalItems": 7, "totalPages": 1}`. Someone else's
booking id answers 404 `BOOKING_NOT_FOUND`, the same as an id that does not exist.

### Error responses

Errors are returned as `ProblemDetail` JSON. Every error from the inventory and booking service
has a stable `code`, so clients can rely on it even if the message text changes.

Example (shortened):

```json
{
  "status": 404,
  "title": "Customer not found",
  "detail": "Customer not found: 99",
  "code": "CUSTOMER_NOT_FOUND"
}
```

| Status | `code`                                                     | When                                                                 |
|--------|------------------------------------------------------------|----------------------------------------------------------------------|
| 400    | `VALIDATION_FAILED`                                        | invalid request, e.g. missing `eventId`, `ticketCount` ≤ 0 or > 10, capacity ≤ 0 |
| 401    | –                                                          | missing or invalid JWT (gateway)                                     |
| 403    | –                                                          | valid JWT without the required role (gateway)                        |
| 404    | `CUSTOMER_NOT_FOUND`, `EVENT_NOT_FOUND`, `VENUE_NOT_FOUND`, `BOOKING_NOT_FOUND` | customer, event, venue or (your) booking not found |
| 409    | `NOT_ENOUGH_TICKETS`, `CAPACITY_CONFLICT`                  | not enough tickets, or venue capacity smaller than one of its events |
| 429    | `RATE_LIMITED`                                             | over a gateway limit (5 bookings or 60 booking reads per user, 60 catalogue requests per IP, each per minute); wait `Retry-After` seconds |
| 503    | `INVENTORY_UNAVAILABLE`                                    | inventory service not reachable                                      |
| 503    | –                                                          | booking service down (circuit breaker fallback in the gateway)       |


## API documentation

| Swagger UI                 | URL                                   |
|----------------------------|---------------------------------------|
| All services (via gateway) | http://localhost:8090/swagger-ui.html |

The gateway page has a dropdown in the top right corner to switch between services. With the debug
ports (see Option 2), each service also has its own Swagger UI on its port.

## Monitoring

Every service sends traces and metrics with OpenTelemetry to Grafana LGTM
(Grafana, Tempo and Prometheus in one container).

| URL                                             | Description                                                    |
|-------------------------------------------------|----------------------------------------------------------------|
| http://localhost:3000                           | Grafana (admin / admin): traces and metrics                    |
| http://localhost:8090/actuator/health/readiness | gateway readiness; Docker checks each service the same way inside its container |
| http://localhost:8090/actuator/health           | gateway health incl. circuit breaker state (needs a JWT)       |

The circuit breaker appears in the health response after the first request to the booking route.

### Security log

The gateway writes every rejected request (401 and 403) to the `SECURITY` logger:

```powershell
docker compose logs api-gateway | Select-String SECURITY
```

```
WARN ... SECURITY : status=403 user=587300de-... method=POST path=/api/v1/booking ip=172.21.0.1 reason="Access Denied"
```

Keycloak records login events (including failed logins and lockouts) and admin events. You can
see them in the admin console under **Events**. Login events are kept for 30 days; admin events
are kept until you clear them.

### Distributed tracing

A booking shows up as three traces, because the outboxes cut the chain on purpose: the request is
answered once the booking is saved, and the Kafka messages are sent later by a background relay.

| Trace                          | What it covers                                                      |
|--------------------------------|---------------------------------------------------------------------|
| `POST /api/v1/booking`         | gateway → booking → inventory (the pre-check) → saving the booking and its outbox row |
| booking-events                 | booking's relay → order-service → inventory (the reservation) → order's outbox |
| booking-results                | order's relay → booking-service moving the booking to its final status |

All three carry the booking id in their logs. To see them:

1. Create a booking (see [API](#api))
2. Open Grafana → **Explore** → **Tempo** → **Search**
3. Service Name `bookingservice` (or `orderservice`) → **Run query** → open the newest traces

Every request is traced by default; set `TRACING_SAMPLING_PROBABILITY` (see
[Configuration](#configuration-do-this-first)) to trace a share.

How the trace ID travels between services:

| Hop                                       | How                                                                  |
|-------------------------------------------|----------------------------------------------------------------------|
| HTTP (booking → inventory, order → inventory) | `RestClient` from Spring's `RestClient.Builder` adds the `traceparent` header |
| Kafka (relay → order, relay → booking)    | `observation-enabled` on the Kafka template and listener adds the header to the message, so each relay's trace continues in the consumer |

## Tests

| Type        | Where             | What it covers                                              | Needs Docker |
|-------------|-------------------|-------------------------------------------------------------|--------------|
| Unit        | inventory, booking, order | service logic with JUnit 5 and Mockito                     | no           |
| Integration | inventory, booking, order | real MySQL 8.4 via Testcontainers: each service's own Flyway migrations and queries | yes |
| Ownership   | inventory         | runs the real MySQL init script; each service user reaches only its own schema | yes |
| Controller  | booking           | HTTP status codes, JSON, validation, 401 without a token    | no           |
| Security    | inventory         | its own access rules: public catalogue, reservations only for `service`, capacity updates only for `admin` | no |
| Reservation | inventory         | real MySQL: one reservation per booking id, also with 10 parallel calls for the same booking; 30 parallel bookings never oversell | yes |
| Messaging   | booking           | real MySQL and Kafka: the outbox relay publishes and cleans up; results confirm or reject only `PENDING` bookings | yes |
| Order flow  | order             | real MySQL and Kafka with a stub inventory: confirmed, sold out, a booking delivered twice (one reservation, one order), inventory down then up, invalid events to the DLT with a `REJECTED` answer | yes |
| Client      | order             | the client-credentials token is fetched, sent to inventory and cached; reservation answers map to confirmed / rejected; a refused token is retried, not "sold out" | no |
| Unit        | gateway           | `Role` enum and the Keycloak role converter                  | no           |
| Realm       | gateway           | the realm file: no password login on `ticketing-web`, the `order-service` and `ticketing-e2e` clients, the `service` role | no |
| Security    | gateway           | every access rule (401 / 403) with fake tokens, public catalogue, blocked reservations | no |
| Rate limit  | gateway           | booking (POST) and booking reads (GET) per user, the catalogue per IP (with and without a trusted proxy), the 429 `ProblemDetail` | no |
| Smoke       | `scripts/smoke-test.ps1` | the running stack end to end: schema ownership, realm and clients, no password login on the web client, public catalogue, 401/403, inventory's own token check, ticket limit, 202 + `PENDING`, the booking becomes `CONFIRMED`, capacity drops by exactly the booked tickets, my bookings newest first, 404 for unknown bookings, rate limits, security log | needs the running stack |

The booking controller test also checks that more than 10 tickets are rejected.

Run the smoke test against the running stack (`docker compose up -d --build` first). It waits
60 seconds once so the rate limit is full, and prints `PASS` or `FAIL` per check. Its last check
uses up this machine's catalogue limit, so the catalogue answers 429 for about a minute after it:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1
```

`-ExecutionPolicy Bypass` lets this one run through even though Windows blocks scripts by
default; it changes no settings.

Run all tests (Docker Desktop must be running, the rest of the stack does not):

```bash
./mvnw clean test
```

Run only the unit tests:

Linux / macOS (bash):
```bash
./mvnw test -Dtest='*ServiceTest' -Dsurefire.failIfNoSpecifiedTests=false
```
Windows (PowerShell):
```powershell
.\mvnw test "-Dtest=*ServiceTest" "-Dsurefire.failIfNoSpecifiedTests=false"
```

## Other local tools

| Tool                      | URL                                     |
|---------------------------|-----------------------------------------|
| Kafka UI                  | http://localhost:8084                   |
| Keycloak                  | http://localhost:8091                   |

## Known trade-offs

- **One MySQL server:** each service owns its schema and user, but all three schemas run on the
  same MySQL server, so they share its uptime and resources. In production you would give each
  service its own database server (or managed instance) once the load or the teams grow.
- **A short `PENDING` window:** a booking is accepted before its tickets are reserved, so the client
  has to poll for the final status. Usually it takes well under a second; while inventory is down it
  stays `PENDING` until inventory is back.
- **A dead letter rejects the booking:** an event that can't be processed is rejected as
  `INVALID_REQUEST` and parked in `booking-events.DLT` for a person to look at. Nothing replays it
  automatically, so a bug fixed later doesn't bring that booking back.
- **Messages can arrive twice:** the outboxes send at least once (a crash between sending and
  marking a row sends it again). Every consumer is keyed by the booking id, so a repeat changes
  nothing, at the cost of one extra lookup per message.
- **Outbox rows grow until the clean-up:** published rows stay for 7 days (handy for debugging),
  then an hourly job deletes them. Under heavy load the tables would need a shorter window.
- **No cancellations:** a confirmed booking can't be cancelled or refunded, so its tickets never
  return to the event. A cancellation would be one more message through the same outbox path.
- **Three traces per booking:** the outbox relays start their own traces, so a booking isn't one
  trace end to end. Storing the `traceparent` on the outbox row would join them.
- **Tracing samples 100% of requests by default:** fine for local development. In production set
  `TRACING_SAMPLING_PROBABILITY` to a smaller share to keep the trace storage cost down.
- **A password-login client for tests:** `ticketing-e2e` accepts username and password so the
  scripts can log in as `demo-user`. It is confidential (it needs its secret), but in any shared
  environment you would delete it from the realm.

- **Booking reads the catalogue anonymously:** booking-service checks events through the public
  catalogue, without a token of its own. It only reads public data, so it needs no client.
- **The catalogue limit is per IP:** many people behind one address (an office, a school, mobile
  carrier NAT) share 60 requests per minute, and behind a proxy that is not trusted, everyone
  shares the proxy's one bucket.
- **Rate limits live in memory:** each gateway instance counts on its own, and a restart resets
  the counts. With several gateway instances, the buckets would need a shared store such as Redis.
- **Lockouts can be triggered by others:** brute-force protection locks by username, so anyone who
  knows a username (for example a published demo login) can keep that account temporarily locked
  with wrong passwords. Real systems add CAPTCHAs or IP-based limits in front of the login page.

## Roadmap

- [x] Multi-module Maven setup with four services
- [x] Kafka event flow between booking and order service
- [x] API gateway with Keycloak JWT security and circuit breaker
- [x] Flyway migrations, validation, global error handling
- [x] Unit tests for inventory and booking services
- [x] Unit tests for the order service and controller tests
- [x] Dockerfiles for all services
- [x] CI pipeline with GitHub Actions
- [x] Integration tests with Testcontainers
- [x] Distributed tracing and metrics with OpenTelemetry and Grafana
- [x] Credentials moved to `.env`, non-root database user, rotated client secret
- [x] Production foundations: health checks, non-root containers, HTTP timeouts, pinned images, `ErrorCode` enum
- [x] Role-based access with a `Role` enum, customer taken from the JWT, issuer and audience checks, services reachable only through the gateway
- [x] OWASP hardening: rate limiting, ticket limit, Keycloak brute-force protection and password policy, login events, security log, Keycloak 26 upgrade
- [x] Database per service: own schema, user and Flyway history per service, MySQL 8.4, an event catalogue with real venues
- [x] Service-to-service auth: order-service uses its own client-credentials token, inventory checks tokens itself, PKCE-only web client, public catalogue with a per-IP limit
- [x] Reliable bookings: transactional outbox in booking and order, idempotent reservations keyed by booking id, booking status (`PENDING` → `CONFIRMED`/`REJECTED`) and a list of my bookings, dead-letter topic
- [x] Configuration and docs: configurable trace sampling, README rewritten for the new booking flow
- [x] A website for the catalogue and bookings (Next.js, in [`web/`](web/README.md)), running on sample data until the live sign-in is added
- [ ] Booking cancellations
- [ ] Kafka in KRaft mode (no ZooKeeper) and without the unused schema registry