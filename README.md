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

Passwords and the Keycloak client secret are not stored in the repository. Copy the template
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

`DEMO_USER_PASSWORD` must be at least 12 characters and differ from the username, because the
realm has a password policy. Otherwise the realm import fails and Keycloak has no
`ticketing-security-realm`.

### Upgrading from an older checkout

Keycloak imports the realm file only on its very first start. If your Keycloak data was created
before the brute-force protection, password policy and Keycloak 26 upgrade, start it fresh once.
First make sure `DEMO_USER_PASSWORD` in your `.env` has at least 12 characters (older `.env`
files used `change-me`), then:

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
| order-service     | `DB_USERNAME=order_svc;DB_PASSWORD=<ORDER_DB_PASSWORD from .env>`         |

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

Every API request needs a bearer token from Keycloak. Only Swagger UI, the API docs and the
health probes are public.

- Keycloak admin console: http://localhost:8091 (user `admin`, password `KEYCLOAK_ADMIN_PASSWORD` from `.env`)
- Realm: `ticketing-security-realm`

### Who can log in

| Login                 | Who                               | Role    | Client                               |
|-----------------------|-----------------------------------|---------|--------------------------------------|
| `demo-user`           | a customer (linked to customer 1) | `user`  | `ticketing-web` (public, PKCE)       |
| `ticketing-client-id` | a machine, e.g. a back-office job | `admin` | itself (client credentials + secret) |

Passwords and the client secret are in `.env` (`DEMO_USER_PASSWORD`, `TICKETING_CLIENT_SECRET`).

### Access rules (checked by the gateway)

| Request                    | Allowed for     |
|----------------------------|-----------------|
| `GET /api/v1/inventory/**` | `user`, `admin` |
| `POST /api/v1/booking`     | `user`          |
| `PUT /api/v1/inventory/**` | `admin`         |
| anything else              | nobody (403)    |

Tokens must be issued by this realm (`iss`) and meant for this API (`aud: ticketing-api`).
A missing or invalid token returns 401; a valid token without the right role returns 403.

Each user can send at most 5 booking requests per minute. The limit refills gradually (one
request every 12 seconds), also counts requests the booking service rejects (for example 400
or 409), and lives in the gateway's memory. Requests stopped by the gateway itself (401, 403,
429) don't count. The 6th request in a minute gets 429 with a `Retry-After` header.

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

Log in as `demo-user` with `DEMO_USER_PASSWORD` from `.env`.

As the admin machine: Grant type `Client Credentials`, the same Access Token URL, Client ID
`ticketing-client-id` and Client secret `TICKETING_CLIENT_SECRET` from `.env`.

### Get tokens in PowerShell

```powershell
Set-ExecutionPolicy -Scope Process Bypass   # Windows blocks scripts by default; this allows them in this window only
. .\scripts\dev-tokens.ps1
```

Reads `.env`, stores fresh tokens in `$user` and `$admin` and adds two helpers:
`Test-Api GET http://localhost:8090/api/v1/inventory/events $user` prints the HTTP status, and
`Show-Token $user` shows the token's issuer, audience and roles. Tokens expire after 5 minutes.

> Keycloak reads the realm file only on its first start and fills in the `${...}` values from
> `.env`. Its data lives in its own MySQL container, so it survives `docker compose down`. To change
> the secret or passwords later, run `docker compose down`, delete `volume-data/mysql_keycloak_data`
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
| Unit        | gateway           | `Role` enum and the Keycloak role converter                  | no           |
| Security    | gateway           | every access rule (401 / 403) with fake tokens               | no           |
| Rate limit  | gateway           | the per-user booking limit and its 429 `ProblemDetail`       | no           |
| Smoke       | `scripts/smoke-test.ps1` | the running stack end to end: schema ownership, realm hardening, 401/403, catalogue, ticket limit, rate limit, security log, capacity | needs the running stack |

The integration tests also run 30 bookings in parallel against the same event to check that
the capacity update never oversells. The booking controller test also checks that more than
10 tickets are rejected.

Run the smoke test against the running stack (`docker compose up -d --build` first). It waits
60 seconds once so the rate limit is full, and prints `PASS` or `FAIL` per check:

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
- **Password login enabled for testing:** `ticketing-web` also accepts username and password
    directly (Direct Access Grants), so scripts can get tokens. Real apps should only use
    Authorization Code with PKCE.
- **Service-to-service calls are not authenticated:** order-service calls inventory without a
  token; inventory relies on being reachable only inside Docker's network. The next step would be
  client-credentials tokens between services or mTLS.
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