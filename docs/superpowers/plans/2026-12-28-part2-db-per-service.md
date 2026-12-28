# Part 2: Database per service, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each service owns its own MySQL schema and database user (inventory, booking, orders),
and the inventory schema starts with the real event catalogue the website will show.

**Architecture:**
- One MySQL 8.4 server, three schemas, and three users. Each user is granted privileges on its
  own schema only.
- An init script creates the schemas and users on a fresh data volume.
- Each service runs Flyway on its own schema with a clean `V1` history. There are no
  cross-service foreign keys.

**Tech Stack:** MySQL 8.4 LTS, Flyway, Spring Boot 4.1, Testcontainers, Docker Compose, PowerShell 5.1.

**Spec:** `docs/superpowers/specs/2026-12-28-finish-backend-design.md`: §4.2, and §8 items 2 and 6.
The `reservation` table, the outbox tables and `processed_booking` are Part 4 (they come as `V2+`
migrations there, so no second reset).

## Global Constraints

- Branch `db-per-service`, cut from `origin/master` at `226f365`. Repo commit style, past tense,
  Co-Authored-By trailer.
- Pin `mysql:8.4.13` (same as `keycloak-db`) in Compose and in every Testcontainers test.
- Schema names: `inventory`, `booking`, `orders`. Users: `inventory_svc`, `booking_svc`,
  `order_svc`. Env vars: `INVENTORY_DB_PASSWORD`, `BOOKING_DB_PASSWORD`, `ORDER_DB_PASSWORD`. The
  services keep reading `DB_USERNAME` / `DB_PASSWORD`; Compose maps the per-service values onto them.
- The old shared `ticketing` schema and the `DB_USERNAME`/`DB_PASSWORD` entries are removed
  from `.env.example`.
- `*.sh` files are LF in git and in the working copy (`.gitattributes`), because MySQL runs them
  in Linux.
- Event categories: `CONCERT | SPORT | THEATRE | FESTIVAL`. Catalogue: 11 real SK/CZ venues,
  12 invented events in 2027. Event 1 stays at venue 1 (Tehelné pole) with 22,000 tickets at
  99.99, so existing tests and the smoke test keep their numbers.
- Local data is reset once. This removes only the `db-data`/`db-logs` volumes, never the Keycloak
  bind mount.

## Review Focus

1. **CRLF in the init script.** A `.sh` checked out with CRLF fails inside the MySQL container
   ("bad interpreter" / `\r` in passwords). The ownership test copies the real script into a real
   MySQL container, so this case is covered.
2. **The init script runs only on an empty volume.** On an existing volume the schemas never
   appear. The README upgrade note and the smoke test's grants check must make that visible.
3. **Passwords with special characters** (`'`, `$`, spaces) in `.env` break the SQL or the shell.
   The script quotes values; the README says to use letters and digits only.
4. **Diacritics in the catalogue** (Tehelné pole, Křídlovická) must survive Flyway → MySQL →
   JSON as UTF-8. The integration test asserts an accented name.
5. **A service connecting to another's schema by mistake.** The URLs in application.properties
   and in Compose must name the service's own schema. The ownership test proves the grants, and
   each service's Testcontainers test runs its own migrations.

---

### Task 1: MySQL init script and ownership test

**Files:**
- Create: `docker/mysql/init/01-schemas.sh`
- Create: `inventory-service/src/test/java/com/ticketing/inventory/DatabaseOwnershipTest.java`
- Modify: `.gitattributes` (add `*.sh text eol=lf`)

**Interfaces:**
- Produces: the script reads `MYSQL_ROOT_PASSWORD`, `INVENTORY_DB_PASSWORD`,
  `BOOKING_DB_PASSWORD` and `ORDER_DB_PASSWORD`, then creates the 3 schemas (`utf8mb4`) and the 3
  users (`'%'` host), each with `ALL PRIVILEGES ON <own schema>.*` only. It is safe to *source*
  (the MySQL entrypoint sources non-executable `.sh`): no `set -u`, no `exit`. It fails with a
  `${VAR:?}` message when a variable is missing.

- [ ] **Step 1: Write the failing test.** A plain JUnit + Testcontainers test (no Spring context).
  It uses `new MySQLContainer("mysql:8.4.13")` with the three env vars set to test values, and
  copies `../docker/mysql/init/01-schemas.sh` to `/docker-entrypoint-initdb.d/01-schemas.sh`.
  - `inventoryUser_canCreateTablesInItsOwnSchema`: as `inventory_svc`, `CREATE TABLE inventory.t (id INT)`
    succeeds.
  - `inventoryUser_cannotReadBookingSchema`: as `inventory_svc`, `SELECT * FROM booking.customer` throws
    `SQLException` whose message contains `denied`.
  - `eachServiceUser_hasGrantsOnExactlyOneSchema`: as root, `SELECT user, db FROM mysql.db WHERE user LIKE '%\_svc'`
    returns exactly `{inventory_svc=inventory, booking_svc=booking, order_svc=orders}`.
- [ ] **Step 2: Run it, expect FAIL** (script file missing → copy fails).
  Run: `.\mvnw -pl inventory-service test "-Dtest=DatabaseOwnershipTest"`
- [ ] **Step 3: Write the script** (+ `.gitattributes` line; renormalize so the working copy is LF).
- [ ] **Step 4: Run it, expect PASS** (3 tests).
- [ ] **Step 5: Commit** "Added a MySQL init script that gives each service its own schema and user".

### Task 2: Inventory owns the catalogue

**Files:**
- Delete: `inventory-service/src/main/resources/db/migration/V1__init.sql` … `V6__link_customer_to_keycloak_user.sql`
- Create: `.../db/migration/V1__create_catalogue.sql` (venue: `id, name, address, city, country CHAR(2), total_capacity`;
  event: `id, name, category VARCHAR(16), starts_at DATETIME, venue_id FK, total_capacity, left_capacity, ticket_price DECIMAL(10,2)`)
- Create: `.../db/migration/V2__insert_catalogue.sql` (11 venues, 12 events, as listed in the ledger ruling)
- Create: `inventory-service/src/main/java/com/ticketing/inventory/entity/EventCategory.java` (enum)
- Modify: `entity/Event.java` (+ `category` `@Enumerated(STRING)`, `startsAt LocalDateTime`), `entity/Venue.java` (+ `city`, `country`)
- Modify: `response/EventInventoryResponse.java` (+ `category`, `startsAt`), `response/VenueInventoryResponse.java` (+ `address`, `city`, `country`), `service/InventoryService.java` (map them)
- Modify: `application.properties` (URL → `/inventory`, user default `inventory_svc`)
- Test: `InventoryIntegrationTest.java`, `service/InventoryServiceTest.java`

- [ ] **Step 1: Failing tests.**
  - Integration (image → `mysql:8.4.13`):
    - `flywayMigrations_loadSampleData` asserts that event 1 has the new name, category `CONCERT`
      and starts on `2027-06-12T19:30`, and that venue 1 is `Tehelné pole` (diacritic), city
      `Bratislava`, country `SK`.
    - New `catalogue_has12EventsWithinVenueCapacity` asserts 12 events, 11 venues, and that every
      event's total capacity is ≤ its venue's.
  - Unit: `getEventInventory_mapsCategoryStartAndVenue` and
    `getVenueInformation_includesAddressCityCountry`.
- [ ] **Step 2: Run, expect FAIL** (compile errors on the new fields count as RED here).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `.\mvnw -pl inventory-service verify`, expect PASS** (all inventory tests,
  including the 30-thread oversell test).
- [ ] **Step 5: Commit** "Moved inventory to its own schema with the event catalogue".

### Task 3: Booking owns customers

**Files:**
- Modify: `booking-service/pom.xml` (+ `spring-boot-starter-flyway`, `flyway-mysql`;
  test: `spring-boot-testcontainers`, `testcontainers-junit-jupiter`, `testcontainers-mysql`)
- Create: `booking-service/src/main/resources/db/migration/V1__create_customer.sql`, `V2__insert_demo_customer.sql`
  (customer 1 Jozko Mrkvicka, `keycloak_id = '8f2b6c1e-4d3a-4b7e-9a51-2c6e0f9d7b13'`, unique)
- Modify: `application.properties` (URL → `/booking`, user default `booking_svc`)
- Test: `booking-service/src/test/java/com/ticketing/booking/CustomerRepositoryIntegrationTest.java`

- [ ] **Step 1: Failing test.** `@SpringBootTest` + `@Testcontainers` + `@ServiceConnection MySQLContainer("mysql:8.4.13")`.
  `demoCustomer_isLinkedToKeycloakUser` asserts that `findByKeycloakId("8f2b6c1e-…")` returns
  id 1. `keycloakId_isUnique` asserts that saving a second customer with the same id throws
  `DataIntegrityViolationException`.
- [ ] **Step 2: Run, expect FAIL** (no `customer` table).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run `.\mvnw -pl booking-service verify`, expect PASS.**
- [ ] **Step 5: Commit** "Moved customers to booking-service's own schema".

### Task 4: Order owns orders

**Files:**
- Modify: `order-service/pom.xml` (same additions as Task 3)
- Create: `order-service/src/main/resources/db/migration/V1__create_orders.sql` (`orders`:
  `id, total, quantity, placed_at, customer_id, event_id`; no foreign keys)
- Modify: `entity/Order.java` (`@Table(name = "orders")`), `application.properties` (URL → `/orders`,
  user default `order_svc`)
- Test: `order-service/src/test/java/com/ticketing/order/OrderRepositoryIntegrationTest.java`
  (`spring.kafka.listener.auto-startup=false`)

- [ ] **Step 1: Failing test.** `savedOrder_getsIdAndPlacedAt`: save an order for customer 1 / event 1,
  re-read it, and assert that the id and `placedAt` are not null and the total is `199.98`.
  `order_acceptsUnknownCustomerAndEvent`: customer 999 / event 999 saves fine (no cross-service FKs).
- [ ] **Step 2: Run, expect FAIL.** · **Step 3: Implement.** · **Step 4: `.\mvnw -pl order-service verify` PASS.**
- [ ] **Step 5: Commit** "Moved orders to order-service's own schema".

### Task 5: Compose wiring, live check

**Files:**
- Modify: `docker-compose.yml`
  - `mysql`: image `mysql:8.4.13`; drop `MYSQL_DATABASE`/`MYSQL_USER`/`MYSQL_PASSWORD`; pass the 3
    passwords; mount `./docker/mysql/init:/docker-entrypoint-initdb.d:ro`
  - services: per-service `SPRING_DATASOURCE_URL`, `DB_USERNAME`, and
    `DB_PASSWORD: ${X_DB_PASSWORD:?set in .env}`
  - header comments
- Modify: `.env.example`; the owner's `.env` gets the 3 new variables (generated letters+digits;
  never printed)
- Modify: `scripts/smoke-test.ps1`: new check `service users own one schema each` (as root
  inside the container: `docker compose exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -N -e "SELECT user, db FROM mysql.db WHERE user LIKE ''%\_svc''"'`).
  Expect exactly the 3 pairs; on failure the detail says to reset the MySQL volume.

- [ ] **Step 1: Run the smoke test against the current stack, expect the new check to FAIL**
  (old volume).
- [ ] **Step 2: Reset local MySQL data:** `docker compose down`;
  `docker volume rm ticketingsystem_db-data ticketingsystem_db-logs`;
  `docker compose up -d --build`.
- [ ] **Step 3: Smoke test → 11/11 PASS.** Full `.\mvnw -B clean verify` → BUILD SUCCESS.
- [ ] **Step 4: Commit** "Wired each service to its own database in Compose".

### Task 6: README

- [ ] Update:
  - architecture diagram (three schemas)
  - Services table (+ schema column)
  - Tech stack (MySQL 8.4)
  - Features (database per service)
  - Configuration (new `.env` variables, letters and digits only)
  - IDE run configs (`DB_USERNAME=inventory_svc;DB_PASSWORD=<INVENTORY_DB_PASSWORD>` etc.)
  - Sample data (the catalogue, customer 1)
  - upgrade note (remove the MySQL volume once; Keycloak untouched)
  - Tests table (ownership test, booking/order Testcontainers)
  - Known trade-offs (shared database → "one MySQL server, separate schemas")
  - Roadmap
- [ ] Commit "Documented database per service in README".
