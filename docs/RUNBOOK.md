# Runbook

What to do when the local stack misbehaves. The commands are for PowerShell, run from the project folder.

## Quick check

```powershell
docker ps --format "table {{.Names}}\t{{.Status}}"
```

`mysql`, `keycloak-mysql`, `lgtm` and the four services should say `healthy`; the rest only say `Up`.
Then test everything end to end (about 75 seconds, makes 5 small bookings for event 1 and cancels one of them):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1
```

## Where to look

A container's logs are gone once it is recreated, for example after an update.

| What | How |
|------|-----|
| Logs of one service | `docker compose logs --tail 100 order-service` |
| One booking everywhere | `docker compose logs booking-service order-service inventory-service \| Select-String "<booking id>"` |
| One booking or request in one picture | Copy the first id in the `[trace-span]` part of any of its log lines, then Grafana (http://localhost:3000) > Explore > Tempo. A booking's trace runs from the gateway to its final status; a cancellation has its own |
| Kafka messages | Kafka UI, http://localhost:8084 |
| Refused logins and rights | Lines with `SECURITY` in the `api-gateway` log |

For database questions, load this helper first. It asks for no password:

```powershell
function Sql($query) { $query | docker compose exec -T mysql sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot -t' }
```

## Problems

### `docker compose up` says a variable is "missing a value"

`.env` is missing or incomplete. If there is no `.env` yet, run `scripts\create-env.ps1`. If there is one, compare it
with `.env.example` and add what's missing.

### Bookings stay PENDING

This is what should happen while something behind booking-service is down: nothing is lost, and the bookings
finish by themselves once it's back. Find out what is stuck:

1. Is `order-service`, `inventory-service` or `kafka-broker` down? Check with the quick check above, then start it:
   `docker compose up -d order-service`
2. Are messages waiting? `LAG` should be 0:

   ```powershell
   docker compose exec -T kafka-broker kafka-consumer-groups --bootstrap-server kafka-broker:29092 --describe --all-groups
   ```

   Lag in `order-service`: read its log. It retries with a pause of up to 30 seconds while inventory, Keycloak or its
   database is down, so give it that long after a fix.
3. Did the messages leave the database? Both counts should be 0. If they grow, the service can't reach Kafka:

   ```powershell
   Sql "select count(*) from booking.outbox_event where published_at is null; select count(*) from orders.outbox_event where published_at is null;"
   ```

Don't change a booking's status by hand: the answer that is still on its way would then be ignored.

### There are messages in `booking-events.DLT`

order-service couldn't process them. If a message still had a readable booking id, its booking was rejected as
`INVALID_REQUEST`. The reason is stored with the message: open the topic in Kafka UI and look at the header
`kafka_dlt-exception-message`. To list the messages:

```powershell
docker compose exec -T kafka-broker kafka-console-consumer --bootstrap-server kafka-broker:29092 --topic booking-events.DLT --from-beginning --timeout-ms 5000
```

Sending the message again doesn't help: the booking already has its answer. Fix the cause, then book again.

### Bookings stay CANCELLING

First check the same things as for PENDING above: usually something is down and it finishes by itself. If not, look for
the booking in `booking-cancellations.DLT` (the command above, with that topic name). Its tickets may or may not be back
already. This shows it, `released_at` is filled in when they are:

```powershell
Sql "select * from inventory.reservation where booking_id = '<booking id>'; select * from orders.orders where booking_id = '<booking id>';"
```

Fix the cause, then send the message again. Unlike a booking, a cancellation can safely be repeated, because tickets are
given back only once:

```powershell
'<booking id>|{"bookingId":"<booking id>"}' | docker compose exec -T kafka-broker kafka-console-producer --bootstrap-server kafka-broker:29092 --topic booking-cancellations --property parse.key=true --property "key.separator=|"
```

### Booking fails with 503

- `INVENTORY_UNAVAILABLE`: booking-service got no usable answer from inventory-service. Its log says why
  (`Inventory call failed`). Then check the inventory-service log.
- `Booking service is down`: the gateway stopped calling booking-service. It tries again after 5 seconds.

### Logging in fails (401), or the smoke test says the realm is old

Keycloak imports `docker/keycloak/realms` only on its first start, so later changes to that file, or to the passwords in
`.env`, don't reach it. Start it with fresh data and keep the old data as a backup:

```powershell
docker compose rm -sf keycloak keycloak-db
Rename-Item volume-data\mysql_keycloak_data "mysql_keycloak_data_$(Get-Date -Format yyyyMMdd_HHmmss)"
docker compose up -d keycloak
```

It takes one to two minutes. Users and settings added by hand in Keycloak exist only in the backup afterwards.
Bookings aren't affected.

### Requests are refused with 429

The gateway's limits per minute: 5 bookings, 10 cancellations and 60 booking reads per user, and 60 catalogue reads per
IP address. Wait for the number of seconds in `Retry-After`. The limits are in `apigateway/src/main/resources/application.yml`.

### The website's contact form refuses every message

In production it needs real Turnstile keys, see [the website's README](../web/README.md#settings). The server log
says `captcha unavailable` and why.

## Routine work

### Update one service after a code change

```powershell
docker compose up -d --build --no-deps order-service
```

### Change how many tickets an event has

Needs the `admin` role. The number is the new total, sold tickets included. It can't be lower than what is sold or higher
than the venue's seats (409).

```powershell
. .\scripts\dev-tokens.ps1
Test-Api PUT http://localhost:8090/api/v1/inventory/event/12/capacity $admin '{"totalCapacity":2800}'
```

### Start over with empty databases

MySQL and Keycloak read their passwords only on their first start, so this is also how to change them.
**It deletes all bookings and orders.**

```powershell
docker compose down -v
Rename-Item volume-data\mysql_keycloak_data "mysql_keycloak_data_$(Get-Date -Format yyyyMMdd_HHmmss)"
docker compose up -d
```

### The dependency check fails on GitHub

A library we use has a known vulnerability; the log names it and the fixed version. Update what brings it in (usually
Spring Boot). If that isn't out yet, set the fixed version in the root `pom.xml`, as done there for `lz4-java`.
