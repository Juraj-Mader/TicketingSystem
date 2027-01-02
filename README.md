# Ticketing System

![CI](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/ci.yml/badge.svg)
![Web](https://github.com/Juraj-Mader/TicketingSystem/actions/workflows/web.yml/badge.svg)

A ticket booking backend in Java and Spring Boot, plus a website for it called Perfora. I built it
to learn how microservices talk to each other, and what happens to a booking when one of them is down.

**Website: [perfora-tau.vercel.app](https://perfora-tau.vercel.app)** (Slovak, Czech, English)

[![The Perfora home page: a theatre cut open, where every room is a page of the website](docs/perfora.png)](https://perfora-tau.vercel.app)

The site runs on sample data in the browser. It isn't connected to this backend yet.

## What I built and where I used AI

This is a learning project, and I wrote a big part of the backend myself. I started in July 2026 and built
it up step by step: the four services, Kafka between them, the gateway, Keycloak login and roles, Docker,
tracing and tests.

At the end of December 2026 I started using Claude (an AI assistant) to take it further:

- **Backend:** a separate database per service, logins between services, and bookings that survive an
  outage (the outbox, retries and dead letters). Later also cancelling a booking and following one booking
  through all the services in a single trace.
- **Website:** built with Claude.

Commits made with Claude's help are marked `Co-Authored-By: Claude`, so you can see which is which.

## How a booking works

```
client -> gateway -> booking -> Kafka -> order -> inventory
                        ^                  |
                        +----- Kafka ------+
```

1. The gateway checks the Keycloak token and passes the request on.
2. The booking service asks inventory if there are enough tickets, saves the booking as `PENDING` and
   answers without waiting for the rest.
3. The order service picks it up from Kafka and reserves the tickets in inventory.
4. The result comes back through Kafka and the booking becomes `CONFIRMED` or `REJECTED`.

A confirmed booking can be cancelled until the event starts (`POST /api/v1/booking/{id}/cancellation`). It
goes the same way: the booking becomes `CANCELLING`, the order service gives the tickets back in inventory,
and then it's `CANCELLED`.

If Kafka is down, bookings wait in an outbox table and go out later. If a message arrives twice, the
booking id stops it from taking tickets, or giving them back, twice.

Each booking is one trace in Grafana, from the gateway to its final status, so you can see where its time went.

| Folder              | What it does                                    |
|---------------------|-------------------------------------------------|
| `apigateway`        | the only public service: login checks, rate limits |
| `booking-service`   | customers and bookings                          |
| `order-service`     | processes bookings and stores orders            |
| `inventory-service` | venues, events and free seats                   |
| `web`               | the website ([its own README](web/README.md))   |

Built with Java 21, Spring Boot 4, Kafka, MySQL, Keycloak, Docker Compose, Testcontainers and
Grafana. The website is Next.js and TypeScript.

## Running it

You need Docker. The first command creates `.env` with random passwords, the second starts everything:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\create-env.ps1
docker compose up -d --build
```

Without PowerShell, copy `.env.example` to `.env` and fill in every empty value yourself.

| What       | Where                                 |
|------------|---------------------------------------|
| Swagger UI | http://localhost:8090/swagger-ui.html |
| Keycloak   | http://localhost:8091                 |
| Kafka UI   | http://localhost:8084                 |
| Grafana    | http://localhost:3000 (admin / admin) |

You can list events without logging in. To book, load the helpers in PowerShell; they put a token
for `demo-user` in `$user`. This books two tickets and then lists your bookings. `Test-Api` prints only
the status code, so expect 202 and 200:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
. .\scripts\dev-tokens.ps1
Test-Api POST http://localhost:8090/api/v1/booking $user '{"eventId":1,"ticketCount":2}'
Test-Api GET http://localhost:8090/api/v1/booking $user
```

MySQL and Keycloak read the passwords from `.env` only on their first start. If you change them later,
run `docker compose down -v`, delete `volume-data/mysql_keycloak_data` and start again. This wipes the
local data.

Something not working? See the [runbook](docs/RUNBOOK.md).

## Tests

```bash
./mvnw clean test
```

You need JDK 21 and a running Docker, because some tests start a real MySQL and Kafka. With the whole
stack up, `scripts/smoke-test.ps1` tests it end to end.

## What's missing

Feature:

- The website isn't connected to the backend. It can already read events from the gateway, but booking
  needs a real Keycloak login on the site.

Technical limits:

- Kafka still needs ZooKeeper, which Kafka 4 no longer supports.
- Messages in the dead letter topics have to be checked by hand. Nothing sends them again automatically.
- The gateway counts rate limits in memory, so running several gateways would need a shared store like Redis.
- All services share one MySQL server, although each has its own schema and user.
