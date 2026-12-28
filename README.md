# Ticketing System

![CI](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/ci.yml/badge.svg)

Backend for booking event tickets, split into Spring Boot microservices. I built it to practice
service-to-service communication with REST and Kafka, securing an API gateway with Keycloak, testing
with Testcontainers, and running the whole system with Docker Compose.

## How it works

1. The client sends a booking request to the API gateway.
2. The gateway checks the JWT (signature, issuer, audience, roles) and forwards the request to the booking service.
3. The booking service checks the token again, finds the customer linked to the token's user and asks
   the inventory service if there are enough tickets.
4. If there are, it publishes a `BookingEvent` to the `booking-events` Kafka topic.
5. The order service consumes the event and asks the inventory service to lower the event capacity.
6. Only when the capacity update succeeds, the order service saves the order. If the event is sold
   out in the meantime, the order is rejected and nothing is saved.

```
Client --> API Gateway :8090   (the only public entry point)
               |
       +-------+--------+
       v                v
    booking ------> inventory
       |                ^
       | Kafka          | REST
       v                |
     order -------------+

MySQL :3306, one schema and one user per service:
  inventory  (inventory_svc)  venues, events, capacity
  booking    (booking_svc)    customers
  orders     (order_svc)      orders
```

Each service owns its data: its database user can only reach its own schema, and there are no
foreign keys between schemas. Services share data only through REST calls and Kafka events.

## Services

| Service           | Port            | Database schema | Description                                                         |
|-------------------|-----------------|-----------------|---------------------------------------------------------------------|
| apigateway        | 8090 (public)   | none            | routing, JWT checks, role-based access, circuit breaker, Swagger UI |
| inventory-service | 8080 (internal) | `inventory`     | venues, events and remaining capacity                               |
| booking-service   | 8081 (internal) | `booking`       | takes the customer from the JWT, checks tickets, publishes to Kafka |
| order-service     | 8082 (internal) | `orders`        | consumes booking events, updates inventory, saves orders            |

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
| Security                 | JWT from Keycloak checked at the gateway and again in booking (issuer, audience); roles via a Role enum; default deny   |
| Event-driven orders      | booking and order service communicate over Kafka                           |
| No overbooking           | capacity is lowered with one atomic SQL update (`left_capacity >= n`)      |
| Fault tolerance          | circuit breaker on the booking route with a fallback response              |
| Clear error responses    | `ProblemDetail` JSON with a stable `code` from an `ErrorCode` enum         |
| Request validation       | `@Valid` with `@NotNull` and `@Positive` on the booking request            |
| Ticket limit             | at most 10 tickets per booking (`@Max` on the booking request)             |
| Rate limiting            | 5 bookings per user per minute at the gateway (Bucket4j); 429 `ProblemDetail` with `Retry-After` |
| Login protection         | Keycloak temporarily locks an account after 5 failed logins (1 minute, growing up to 15), or for 1 minute after two failed logins less than a second apart (brute-force protection); passwords need 12+ characters and must differ from the username; login and admin events are recorded |
| Security log             | every 401 and 403 at the gateway is logged to the `SECURITY` logger with user, method, path and IP; line breaks are stripped so nobody can fake log lines |
| Database per service     | one schema and one MySQL user per service; each user can only reach its own schema |
| Database migrations      | each service's Flyway creates its own tables and sample data on startup    |
| API documentation        | Swagger UI per service and aggregated in the gateway                       |
| Automated tests and CI   | unit, controller and Testcontainers tests run on every push                |
| Distributed tracing      | one booking = one trace across all services and Kafka (OpenTelemetry)      |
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
| `demo-user`           | the same customer, from scripts   | `user`    | `ticketing-e2e` (confidential, password login, for tests) |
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
| `GET /api/v1/booking/**`               | `user`                          | 60 per minute per user |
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

| Request                                         | Allowed for         |
|-------------------------------------------------|---------------------|
| `GET /api/v1/inventory/**`                      | everyone            |
| `PUT /api/v1/inventory/event/{id}/capacity/{n}` | `admin`, `service`  |
| `PUT /api/v1/inventory/venue/{id}/capacity/{n}` | `admin`             |
| anything else                                   | nobody              |

It accepts tokens meant for `ticketing-api` (passed on by the gateway) and for
`inventory-service` (order-service's own). order-service gets its token with client
credentials, keeps it until it expires, and sends it with every capacity update.

If the token is refused (401 or 403) or Keycloak cannot issue one, order-service retries the
booking with a growing pause (1 s, 2 s, 4 s, … at most 30 s) until it works, because a person has
to fix the cause and the booking must not be lost. Orders behind it on the same partition wait
meanwhile. Any other failure keeps Spring Kafka's default: 10 quick attempts, then the record is
skipped (Part 4 replaces this with an outbox and a dead-letter topic).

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
| POST   | `/api/v1/booking`                                | create a booking               | user        |

Example booking request:

```json
{
  "eventId": 1,
  "ticketCount": 2
}
```

There is no `userId`: the booking service takes the customer from the token.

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
| 404    | `CUSTOMER_NOT_FOUND`, `EVENT_NOT_FOUND`, `VENUE_NOT_FOUND` | customer, event or venue not found                                   |
| 409    | `NOT_ENOUGH_TICKETS`, `CAPACITY_CONFLICT`                  | not enough tickets, or venue capacity smaller than one of its events |
| 429    | `RATE_LIMITED`                                             | more than 5 booking requests in a minute (gateway); wait `Retry-After` seconds |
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

One booking is one trace across all services.

To see it yourself:

1. Create a booking (see [API](#api))
2. Open Grafana → **Explore** → **Tempo** → **Search**
3. Service Name `bookingservice` → **Run query** → open the newest trace

How the trace ID travels between services:

| Hop                                       | How                                                                  |
|-------------------------------------------|----------------------------------------------------------------------|
| HTTP (booking → inventory, order → inventory) | `RestClient` from Spring's `RestClient.Builder` adds the `traceparent` header |
| Kafka (booking → order)                   | `observation-enabled` on the Kafka template and listener adds the header to the message |

## Tests

| Type        | Where             | What it covers                                              | Needs Docker |
|-------------|-------------------|-------------------------------------------------------------|--------------|
| Unit        | inventory, booking, order | service logic with JUnit 5 and Mockito                     | no           |
| Integration | inventory, booking, order | real MySQL 8.4 via Testcontainers: each service's own Flyway migrations and queries | yes |
| Ownership   | inventory         | runs the real MySQL init script; each service user reaches only its own schema | yes |
| Controller  | booking           | HTTP status codes, JSON, validation, 401 without a token    | no           |
| Security    | inventory         | its own access rules: public catalogue, capacity updates for `service` and `admin`, wrong audience | no |
| Client      | order             | the client-credentials token is fetched, sent to inventory and cached; a refused token is retried, not "sold out" | no |
| Unit        | gateway           | `Role` enum and the Keycloak role converter                  | no           |
| Realm       | gateway           | the realm file: no password login on `ticketing-web`, the `order-service` and `ticketing-e2e` clients, the `service` role | no |
| Security    | gateway           | every access rule (401 / 403) with fake tokens, public catalogue, blocked reservations | no |
| Rate limit  | gateway           | booking (POST) and booking reads (GET) per user, the catalogue per IP (with and without a trusted proxy), the 429 `ProblemDetail` | no |
| Smoke       | `scripts/smoke-test.ps1` | the running stack end to end: schema ownership, realm and clients, no password login on the web client, public catalogue, 401/403, inventory's own token check, ticket limit, rate limits, security log, capacity | needs the running stack |

The integration tests also run 30 bookings in parallel against the same event to check that
the capacity update never oversells. The booking controller test also checks that more than
10 tickets are rejected.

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
- **Booking is confirmed before the order is processed:** the booking service answers right after
  publishing the Kafka event. If the event sells out before the order service handles it, the
  order is rejected, but the client has already received a success response.
- **No distributed transaction:** if the capacity update succeeds but saving the order fails, the
  tickets are subtracted without an order. A Saga or Outbox pattern would solve this.
- **Tracing samples 100% of requests:** fine for local development. In production you would
    sample a smaller share to keep the trace storage cost down.
- **A password-login client for tests:** `ticketing-e2e` accepts username and password so the
  scripts can log in as `demo-user`. It is confidential (it needs its secret), but in production
  you would not import it at all.
- **Capacity updates allow the `service` role:** order-service still sets an event's capacity
  directly. Once inventory has a reservation endpoint, capacity updates go back to `admin` only.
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