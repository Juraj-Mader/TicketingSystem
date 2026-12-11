# Ticketing System

![CI](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/ci.yml/badge.svg)

Backend for booking event tickets, split into Spring Boot microservices. I built it to practice
service-to-service communication with REST and Kafka, securing an API gateway with Keycloak, testing
with Testcontainers, and running the whole system with Docker Compose.

## How it works

1. The client sends a booking request to the API gateway.
2. The gateway checks the JWT and forwards the request to the booking service.
3. The booking service checks the customer and asks the inventory service if there are enough tickets.
4. If there are, it publishes a `BookingEvent` to the `booking-events` Kafka topic.
5. The order service consumes the event and asks the inventory service to lower the event capacity.
6. Only when the capacity update succeeds, the order service saves the order. If the event is sold
   out in the meantime, the order is rejected and nothing is saved.

```
Client --> API Gateway :8090
               |
       +-------+--------+
       v                v
 booking :8081 ---> inventory :8080
       |                ^
       | Kafka          | REST
       v                |
 order :8082 -----------+
       |
       v
   MySQL :3306
```

## Services

| Service           | Port | Description                                              |
|-------------------|------|----------------------------------------------------------|
| apigateway        | 8090 | routing, JWT validation, circuit breaker, Swagger UI     |
| inventory-service | 8080 | venues, events and remaining capacity                    |
| booking-service   | 8081 | validates bookings and publishes events to Kafka         |
| order-service     | 8082 | consumes booking events, updates inventory, saves orders |

## Tech stack

- Java 21, Spring Boot 4, Maven (multi-module)
- Spring Cloud Gateway (Server MVC), Resilience4j
- Spring Data JPA, MySQL, Flyway
- Spring Kafka
- OpenTelemetry, Grafana LGTM (Grafana, Tempo, Prometheus)
- Spring Security OAuth2 Resource Server, Keycloak
- Bean Validation, `ProblemDetail` error responses
- springdoc-openapi (Swagger UI)
- JUnit 5, Mockito, AssertJ, Spring MockMvc, Testcontainers
- Docker, Docker Compose, GitHub Actions
- Lombok

## Features

| Feature                  | How                                                                        |
|--------------------------|----------------------------------------------------------------------------|
| Single entry point       | Spring Cloud Gateway routes all requests on port 8090                      |
| Security                 | every API request needs a JWT from Keycloak                                |
| Event-driven orders      | booking and order service communicate over Kafka                           |
| No overbooking           | capacity is lowered with one atomic SQL update (`left_capacity >= n`)      |
| Fault tolerance          | circuit breaker on the booking route with a fallback response              |
| Clear error responses    | `ProblemDetail` JSON with a stable `code` from an `ErrorCode` enum         |                            |
| Request validation       | `@Valid` with `@NotNull` and `@Positive` on the booking request            |
| Database migrations      | Flyway creates the tables and inserts sample data on startup               |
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

1. inventory-service (Flyway creates the tables and the sample data)
2. booking-service
3. order-service
4. apigateway

The services read the database login from environment variables. In each run configuration of
inventory, booking and order service, set `DB_USERNAME=ticketing;DB_PASSWORD=<DB_PASSWORD from .env>`.

### Sample data

Flyway inserts this data, so you can book tickets right away:

| Table    | id | Data                                            |
|----------|----|-------------------------------------------------|
| venue    | 1  | Stadion Tehelne Pole, Bratislava (22,500 seats) |
| event    | 1  | BMTH Concert, 22,000 tickets, 99.99 per ticket  |
| customer | 1  | Jozko Mrkvicka                                  |

### Option 2: everything in Docker

Builds the four services from source and starts them together with the infrastructure:

```bash
docker compose up -d --build
```

The first build takes a few minutes. Stop the services in the IDE first, they use the same ports.

## Authentication

Every request through the gateway needs a bearer token from Keycloak, except the Swagger UI and
API docs.

- Keycloak admin console: http://localhost:8091 (user `admin`, password `KEYCLOAK_ADMIN_PASSWORD` from `.env`)
- Realm: `ticketing-security-realm`
- Grant type: Client Credentials
- Client ID: `ticketing-client-id`
- Client secret: `TICKETING_CLIENT_SECRET` from `.env`

> Keycloak reads the realm file only on its first start and fills in `${TICKETING_CLIENT_SECRET}`
> from `.env`. To change the secret or the Keycloak passwords later, run `docker compose down`,
> delete `volume-data/mysql_keycloak_data` and start again.

The realm is imported automatically on the first start of the Keycloak container. Keycloak stores
its data in its own MySQL container, so the realm survives `docker compose down`.

In Postman, use Authorization > OAuth 2.0 > Get New Access Token with:

| Field          | Value                                                                              |
|----------------|------------------------------------------------------------------------------------|
| Grant type     | Client Credentials                                                                 |
| Access token URL | `http://localhost:8091/realms/ticketing-security-realm/protocol/openid-connect/token` |
| Client ID      | `ticketing-client-id`                                                              |
| Client secret  | `TICKETING_CLIENT_SECRET` from `.env`                                              |

## API

All requests go through the gateway on port 8090.

| Method | Endpoint                                          | Description                    |
|--------|---------------------------------------------------|--------------------------------|
| GET    | `/api/v1/inventory/events`                        | list all events                |
| GET    | `/api/v1/inventory/event/{eventId}`               | one event with capacity, price |
| GET    | `/api/v1/inventory/venue/{venueId}`               | venue details                  |
| PUT    | `/api/v1/inventory/event/{eventId}/capacity/{n}`  | lower the capacity by n        |
| PUT    | `/api/v1/inventory/venue/{venueId}/capacity/{n}`  | set the venue capacity to n    |
| POST   | `/api/v1/booking`                                 | create a booking               |

Example booking request:

```json
{
  "userId": 1,
  "eventId": 1,
  "ticketCount": 2
}
```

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
| 400    | `VALIDATION_FAILED`                                        | invalid request, e.g. missing `eventId`, `ticketCount` ≤ 0 or capacity ≤ 0 |
| 401    | –                                                          | missing or invalid JWT (gateway)                                     |
| 404    | `CUSTOMER_NOT_FOUND`, `EVENT_NOT_FOUND`, `VENUE_NOT_FOUND` | customer, event or venue not found                                   |
| 409    | `NOT_ENOUGH_TICKETS`, `CAPACITY_CONFLICT`                  | not enough tickets, or venue capacity smaller than one of its events |
| 503    | `INVENTORY_UNAVAILABLE`                                    | inventory service not reachable                                      |
| 503    | –                                                          | booking service down (circuit breaker fallback in the gateway)       |


## API documentation

| Swagger UI                  | URL                                   |
|-----------------------------|---------------------------------------|
| All services (via gateway)  | http://localhost:8090/swagger-ui.html |
| Inventory service           | http://localhost:8080/swagger-ui.html |
| Booking service             | http://localhost:8081/swagger-ui.html |

The gateway page has a dropdown in the top right corner to switch between services.

## Monitoring

Every service sends traces and metrics with OpenTelemetry to Grafana LGTM
(Grafana, Tempo and Prometheus in one container).

| URL                                             | Description                                                    |
|-------------------------------------------------|----------------------------------------------------------------|
| http://localhost:3000                           | Grafana (admin / admin): traces and metrics                    |
| http://localhost:8080/actuator/health/readiness | readiness of a service (also on 8081, 8082, 8090), used by Docker |
| http://localhost:8090/actuator/health           | gateway health incl. circuit breaker state (needs a JWT)       |

The circuit breaker appears in the health response after the first request to the booking route.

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
| Integration | inventory         | real MySQL via Testcontainers, Flyway migrations, queries   | yes          |
| Controller  | booking           | HTTP status codes, JSON, validation with `@WebMvcTest`      | no           |

The integration tests also run 30 bookings in parallel against the same event to check that
the capacity update never oversells.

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

- **Shared database:** all services use one MySQL database (`ticketing`). In a real microservice
  setup, each service would own its database.
- **Booking is confirmed before the order is processed:** the booking service answers right after
  publishing the Kafka event. If the event sells out before the order service handles it, the
  order is rejected, but the client has already received a success response.
- **No distributed transaction:** if the capacity update succeeds but saving the order fails, the
  tickets are subtracted without an order. A Saga or Outbox pattern would solve this.
- **Tracing samples 100% of requests:** fine for local development. In production you would
    sample a smaller share to keep the trace storage cost down.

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