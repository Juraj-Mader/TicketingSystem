# Part 4: Reliable Bookings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A booking is never reported done before it is: booking saves it with an outbox row and answers 202, order processes each booking once and reserves tickets idempotently, results flow back so the client can read the booking's status and list.

**Architecture:** Transactional Outbox in booking and order (a `@Scheduled` relay publishes unpublished rows with `FOR UPDATE SKIP LOCKED`), an idempotent consumer in order (`processed_booking`), an idempotent reservation endpoint in inventory (`reservation` keyed by booking id, atomic decrement), and a second topic `booking-results` that booking consumes to finish `PENDING` bookings.

**Tech Stack:** Java 21, Spring Boot 4.1, Spring Kafka, Spring Data JPA, Flyway, MySQL 8.4, Testcontainers (`testcontainers-mysql`, `testcontainers-kafka` with `ConfluentKafkaContainer` on `confluentinc/cp-kafka:7.5.0`, the image Compose already uses).

**Spec:** `docs/superpowers/specs/2026-12-28-finish-backend-design.md` §4.4, overridden by §8.3 and §8.6 (booking list).

## Global Constraints

- Branch `reliable-bookings`, cut from master after Part 3 merged (f0fa527). Small past-tense commits ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- `POST /api/v1/booking` answers **202 Accepted**, `Location: /api/v1/booking/{id}`, body `{ bookingId, status: "PENDING", eventId, ticketCount, totalPrice }` (plus `reason`, `createdAt`).
- Booking status values: `PENDING | CONFIRMED | REJECTED`. Reasons: `SOLD_OUT`, `EVENT_NOT_FOUND`, `INVALID_REQUEST`.
- Booking ids are UUIDs (`CHAR(36)`). Kafka key = booking id on both topics.
- Topics: `booking-events` (BookingRequested), `booking-results` (BookingResult `{ bookingId, status, reason }`), dead letters `booking-events.DLT`.
- Outbox relay: fixed delay 500 ms (`outbox.relay.fixed-delay`), batch 100 (`outbox.relay.batch-size`), waits for the broker ack, sets `published_at`; deletes published rows older than 7 days.
- Order error classes (§8.3): transient (inventory 5xx, timeout, connection refused, 401/403, token request failure, database unavailable) → back-off 1 s doubling to 30 s, **no attempt limit**. Non-retryable (unreadable or invalid event) → straight to `booking-events.DLT`. Anything else → back-off 1 s → 30 s, 6 attempts, then DLT. Every dead letter with a readable `bookingId` that was not processed yet emits `REJECTED/INVALID_REQUEST`.
- Inventory `POST /api/v1/inventory/event/{eventId}/reservations` `{ bookingId, tickets }`: existing reservation for that booking → **200** with it, no second decrement; else atomic decrement + insert → **201**; not enough → **409 `NOT_ENOUGH_TICKETS`**; unknown event → **404 `EVENT_NOT_FOUND`**. Only the `service` role may call it; the gateway keeps denying `reservations`.
- `PUT /api/v1/inventory/event/{id}/capacity/{n}` goes back to **admin only** (the Part 3 ruling ends here).
- `GET /api/v1/booking/{id}` → the caller's own booking, else **404 `BOOKING_NOT_FOUND`** (never 403, so ids can't be probed). `GET /api/v1/booking?page=0&size=20` → the caller's bookings, newest first, `size` capped at 50.
- New Flyway files get the next version in each service (inventory V3, booking V3, order V2): Part 2 is merged and local databases already ran V1/V2, so rewriting them would force another reset. (§8.2's "clean V1" was written before Part 2 merged; see ledger ruling.)
- No secrets in the repo; `docker compose up -d --build` still starts everything from empty.

## Review Focus

1. **The same `booking-events` message delivered twice** (relay crash between send and mark, consumer rebalance): exactly one reservation decrement, one order, the same result emitted again. Task 4's integration test sends one event twice.
2. **Two reservation calls for one booking at the same moment:** one decrement; the loser of the primary-key race answers 200 with the winner's reservation, never 500. Task 1 pins it with a parallel test.
3. **Another customer's booking id:** 404 `BOOKING_NOT_FOUND`, same as an unknown id. Task 2 pins both.
4. **A result that arrives twice, late, or for a booking that doesn't exist:** only `PENDING → final` changes anything; repeats and unknown ids are ignored without errors. Task 3 pins it.
5. **A poison message on `booking-events`:** it goes to the DLT without blocking the partition, and a readable `bookingId` still ends `REJECTED/INVALID_REQUEST`. Task 4 pins it.

---

### Task 1: Inventory, idempotent reservations

**Files:**
- Create: `inventory-service/src/main/resources/db/migration/V3__create_reservation.sql`
- Create: `inventory/entity/Reservation.java`, `inventory/repository/ReservationRepository.java`, `inventory/request/ReservationRequest.java`, `inventory/response/ReservationResponse.java`, `inventory/service/ReservationService.java`
- Modify: `inventory/controller/InventoryController.java`, `inventory/config/SecurityConfig.java`
- Test: `inventory/service/ReservationServiceTest.java` (unit), `inventory/ReservationIntegrationTest.java` (MySQL), `inventory/controller/InventorySecurityTest.java`

**Interfaces:**
- Produces: `POST /api/v1/inventory/event/{eventId}/reservations`, body `{ "bookingId": "<uuid>", "tickets": n }`, response `{ bookingId, eventId, tickets, createdAt }` with 201 (new) or 200 (existing). Errors as ProblemDetail with `code`.
- `ReservationService.reserve(Long eventId, String bookingId, Long tickets) -> ReservationResult` where `record ReservationResult(ReservationResponse reservation, boolean created)`.

- [ ] **Step 1: Write the failing tests**
  - `ReservationIntegrationTest`:
    - `reserve_new_decrementsOnceAndReturnsCreated` (event 1: 22000 → 21998, created=true)
    - `reserve_sameBookingTwice_decrementsOnce` (second call created=false, capacity still 21998)
    - `reserve_notEnoughTickets_throwsAndKeepsCapacity`
    - `reserve_unknownEvent_throwsNotFound`
    - `reserve_sameBookingInParallel_decrementsOnce` (10 threads, one booking id: capacity drops by n exactly once, all calls return the same reservation, none throws)
    - `reserve_thirtyBookingsInParallel_neverOversell` (event capacity set to 20, 30 bookings of 1 ticket: 20 succeed, 10 get NOT_ENOUGH_TICKETS, capacity 0)
  - `InventorySecurityTest`:
    - `service_canReserve` (201/200 path reaches the controller)
    - `admin_andUser_cannotReserve` (403)
    - `anonymous_cannotReserve` (401)
    - `service_cannotChangeCapacityAnymore` (PUT capacity with `service` → 403)
  - Controller JSON: 201 vs 200 status, 400 `VALIDATION_FAILED` for a blank bookingId or tickets ≤ 0.
- [ ] **Step 2: Run** `mvnw -pl inventory-service clean verify` — Expected: compile failure (missing classes), then the security test failures.
- [ ] **Step 3: Implement.**
  - `reservation(booking_id CHAR(36) PK, event_id BIGINT NOT NULL FK event(id), tickets BIGINT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`.
  - `reserve` in one transaction: existing row → return it (created=false). Else check the event exists (404), run `decreaseCapacity` (0 rows → 409), then `saveAndFlush` the reservation (created=true).
  - A duplicate-key `DataIntegrityViolationException` from a parallel call: the transaction rolls back (its decrement too). The controller catches it and answers 200 with the stored reservation, read in a new transaction.
  - Security:
    - `POST /api/v1/inventory/event/*/reservations` → `service`.
    - `PUT …/event/*/capacity/*` → `admin`.
- [ ] **Step 4: Run** `mvnw -pl inventory-service clean verify` — Expected: exit 0.
- [ ] **Step 5: Commit** "Added idempotent ticket reservations to inventory".

### Task 2: Booking, saved with an outbox row, status and list

**Files:**
- Create: `booking-service/src/main/resources/db/migration/V3__create_booking_and_outbox.sql`
- Create: `booking/entity/Booking.java`, `booking/entity/BookingStatus.java`, `booking/entity/RejectReason.java`, `booking/outbox/OutboxEvent.java`, `booking/outbox/OutboxEventRepository.java`, `booking/repository/BookingRepository.java`, `booking/event/BookingRequested.java`, `booking/response/BookingPage.java`
- Modify: `booking/service/BookingService.java`, `booking/controller/BookingController.java`, `booking/response/BookingResponse.java`, `booking/exception/ErrorCode.java`, `booking/exception/GlobalExceptionHandler.java`
- Delete: `booking/event/BookingEvent.java` (replaced by `BookingRequested`)
- Test: `BookingServiceTest`, `BookingControllerTest`, new `BookingRepositoryIntegrationTest` (MySQL)

**Interfaces:**
- Produces:
  - `BookingRequested { String bookingId; Long customerId; Long eventId; Long ticketCount; BigDecimal totalPrice }`, the outbox payload as JSON, type `BookingRequested`, topic `booking-events`.
  - `OutboxEvent(id BIGINT auto, aggregateId, type, topic, payload TEXT, createdAt, publishedAt)`.
  - `BookingResponse { String bookingId; BookingStatus status; RejectReason reason; Long eventId; Long ticketCount; BigDecimal totalPrice; Instant createdAt }`.
  - `BookingPage { List<BookingResponse> items; int page; int size; long totalItems; int totalPages }`.
  - `BookingService.createBooking(String keycloakId, BookingRequest)`, `getBooking(String keycloakId, String bookingId)`, `listBookings(String keycloakId, int page, int size)`.

- [ ] **Step 1: Write the failing tests**
  - `BookingControllerTest`:
    - `createBooking_returns202WithLocationAndPending`
    - `getBooking_own_returns200`
    - `getBooking_unknownOrOthers_returns404BookingNotFound`
    - `listBookings_returnsPage`
    - `listBookings_sizeOver50_isCapped`
  - `BookingServiceTest`:
    - `createBooking_savesPendingBookingAndOutboxRow` (payload carries the booking id, customer id and total price)
    - `createBooking_notEnoughTickets_savesNothing`
    - `getBooking_otherCustomer_throwsBookingNotFound`
  - `BookingRepositoryIntegrationTest`:
    - `createBooking_writesBookingAndOutboxTogether`
    - `createBooking_outboxFails_noBookingSaved` (`@MockitoSpyBean` outbox repository throws on save → no booking row)
    - `listBookings_newestFirst_onlyOwn`
- [ ] **Step 2: Run** `mvnw -pl booking-service clean verify` — Expected: compile failures.
- [ ] **Step 3: Implement.**
  - Tables:
    - `booking(id CHAR(36) PK, customer_id, event_id, ticket_count, total_price DECIMAL(10,2), status VARCHAR(16) NOT NULL, reason VARCHAR(32) NULL, created_at, updated_at, INDEX(customer_id, created_at))`
    - `outbox_event(id BIGINT AUTO_INCREMENT PK, aggregate_id CHAR(36), type VARCHAR(64), topic VARCHAR(128), payload TEXT, created_at, published_at NULL, INDEX(published_at, id))`
  - The inventory pre-check stays outside the transaction (no DB connection held during the HTTP call). The booking and its outbox row are written in one `TransactionTemplate` block.
  - `getBooking` uses `findByIdAndCustomerId`.
  - Remove the direct `kafkaTemplate.send` from `BookingService`.
- [ ] **Step 4: Run** `mvnw -pl booking-service clean verify` — Expected: exit 0.
- [ ] **Step 5: Commit** "Saved bookings with an outbox row and answered 202 with their status".

### Task 3: Booking, outbox relay and results

**Files:**
- Create: `booking/outbox/OutboxRelay.java`, `booking/event/BookingResult.java`, `booking/service/BookingResultListener.java`, `booking/config/SchedulingConfig.java`
- Modify: `booking-service/pom.xml` (+ `testcontainers-kafka` test), `application.properties` (String serializers, consumer group `booking-service`, relay settings)
- Test: `booking/outbox/OutboxRelayIntegrationTest.java`, `booking/service/BookingResultListenerIntegrationTest.java` (MySQL + Kafka)

**Interfaces:**
- Consumes: `OutboxEvent` from Task 2.
- Produces:
  - `BookingResult { String bookingId; BookingStatus status; RejectReason reason }`, read from `booking-results`.
  - `OutboxRelay.publishBatch() -> int` (rows published), `OutboxRelay.deleteOldPublished() -> int`.

- [ ] **Step 1: Write the failing tests**
  - `OutboxRelayIntegrationTest`:
    - `publishBatch_sendsToTopicWithBookingIdKey_andMarksPublished`
    - `publishBatch_skipsPublished`
    - `deleteOldPublished_removesOnlyOldPublishedRows`
  - `BookingResultListenerIntegrationTest`:
    - `confirmedResult_confirmsPendingBooking`
    - `rejectedResult_storesReason`
    - `repeatedOrLateResult_isIgnored` (CONFIRMED then REJECTED → stays CONFIRMED)
    - `resultForUnknownBooking_isIgnored`
- [ ] **Step 2: Run** `mvnw -pl booking-service clean verify` — Expected: compile failures.
- [ ] **Step 3: Implement.**
  - `publishBatch` in one transaction: a native `SELECT … WHERE published_at IS NULL ORDER BY id LIMIT :n FOR UPDATE SKIP LOCKED`, then for each row `kafkaTemplate.send(topic, aggregateId, payload).get(10 s)`, then set `published_at`.
  - The producer sends the JSON string as is (StringSerializer).
  - The result listener runs `UPDATE booking SET status, reason, updated_at WHERE id = ? AND status = 'PENDING'`.
  - `@EnableScheduling` lives in its own config so tests can turn the relay off with `outbox.relay.enabled=false`.
- [ ] **Step 4: Run** `mvnw -pl booking-service clean verify` — Expected: exit 0.
- [ ] **Step 5: Commit** "Published bookings through the outbox and finished them from booking results".

### Task 4: Order, idempotent consumer, reservations and its own outbox

**Files:**
- Create: `order-service/src/main/resources/db/migration/V2__create_processed_booking_and_outbox.sql`
- Create: `order/entity/ProcessedBooking.java`, `order/repository/ProcessedBookingRepository.java`, `order/outbox/OutboxEvent.java`, `order/outbox/OutboxEventRepository.java`, `order/outbox/OutboxRelay.java`, `order/event/BookingRequested.java`, `order/event/BookingResult.java`, `order/client/ReservationOutcome.java`, `order/service/InvalidBookingEventException.java`, `order/service/DeadLetterHandler.java`, `order/config/SchedulingConfig.java`
- Modify: `order/service/OrderService.java`, `order/client/InventoryServiceClient.java`, `order/config/OrderErrorHandlerConfig.java`, `order/entity/Order.java` (+ `bookingId`), `application.properties` (String de/serializers, producer, relay)
- Delete: `order/event/BookingEvent.java`
- Test: `OrderServiceTest` (unit), `OrderErrorHandlerConfigTest`, `InventoryServiceClientTest`, new `OrderFlowIntegrationTest` (MySQL + Kafka + JDK HttpServer stub for token and inventory)

**Interfaces:**
- Consumes: `BookingRequested` JSON from Task 2 (field names identical); the reservation endpoint from Task 1.
- Produces:
  - `BookingResult` JSON on `booking-results` (same fields as Task 3).
  - `InventoryServiceClient.reserve(Long eventId, String bookingId, Long tickets) -> ReservationOutcome` (`RESERVED`, `SOLD_OUT`, `EVENT_NOT_FOUND`, `INVALID_REQUEST`); throws on 401/403, 5xx, I/O.

- [ ] **Step 1: Write the failing tests**
  - `OrderFlowIntegrationTest`:
    - `bookingEvent_reserved_savesOrderAndEmitsConfirmed`
    - `sameEventTwice_oneReservationCallOneOrder_resultEmittedAgain`
    - `soldOut_emitsRejectedSoldOut_noOrder`
    - `inventoryDownThenUp_isRetriedUntilConfirmed` (stub answers 500 twice, then 201)
    - `invalidEvent_goesToDltAndEmitsRejectedInvalidRequest`
    - `unreadableEvent_goesToDlt_noResult`
  - `OrderErrorHandlerConfigTest`:
    - existing auth cases stay unlimited
    - `inventoryUnavailable_isRetriedWithoutLimit` (5xx, `ResourceAccessException`, `CannotGetJdbcConnectionException`)
    - `otherFailures_retrySixTimesThenDeadLetter`
    - `invalidEvent_isNotRetried`
  - `InventoryServiceClientTest`:
    - `reserve_postsBookingIdAndTicketsWithServiceToken`
    - 409 → `SOLD_OUT`
    - 404 → `EVENT_NOT_FOUND`
- [ ] **Step 2: Run** `mvnw -pl order-service clean verify` — Expected: compile failures.
- [ ] **Step 3: Implement.**
  - `processed_booking(booking_id CHAR(36) PK, outcome VARCHAR(16), reason VARCHAR(32) NULL, processed_at)`.
  - `orders` gains `booking_id CHAR(36) NULL UNIQUE` (old rows keep NULL).
  - `outbox_event` has the same shape as booking's.
  - The listener reads the record value as a String and parses it with Jackson. Unreadable or invalid input throws `InvalidBookingEventException`.
  - Then:
    - Already processed → write a fresh outbox row with the stored outcome.
    - Otherwise reserve, then in one transaction write the processed row, the order (if reserved) and the outbox row.
  - `DeadLetterHandler`:
    - is a `ConsumerRecordRecoverer`: it publishes to `booking-events.DLT` via `DeadLetterPublishingRecoverer`;
    - then, if the value has a readable `bookingId` that isn't in `processed_booking`, it records `REJECTED/INVALID_REQUEST` and writes its outbox row.
  - The relay is the same code as booking's (duplicated on purpose, §4.4).
- [ ] **Step 4: Run** `mvnw -pl order-service clean verify` — Expected: exit 0.
- [ ] **Step 5: Commit** "Processed each booking once in order-service with idempotent reservations and an outbox".

### Task 5: Scripts, live check, README

**Files:**
- Modify: `scripts/smoke-test.ps1`, `README.md`, `docker-compose.yml` (only if a new setting needs an env var)

- [ ] **Step 1: Update the smoke test first** and run it against the running (old) stack. Expected: the new checks FAIL (200 instead of 202).
  - "booking accepted": 202 + Location + PENDING.
  - "booking confirmed": poll `GET /api/v1/booking/{id}` until CONFIRMED (≤ 30 s).
  - "capacity dropped by exactly n": the same booking's n tickets, measured around a single booking.
  - "unknown booking is 404": `BOOKING_NOT_FOUND`.
  - "my bookings lists it": `GET /api/v1/booking` contains the id, newest first.
  - "rate limit allows 5" expects 202.
  - "inventory checks tokens" uses `POST /api/v1/inventory/event/999999/reservations`:
    - anonymous 401
    - user 403
    - service 404
    - plus `PUT …/capacity` with the service token → 403.
- [ ] **Step 2: Rebuild the stack** (`docker compose up -d --build`, with the scratch fresh-Keycloak override while the owner's Keycloak data is old) and run the smoke test. Expected: all PASS.
- [ ] **Step 3: README.**
  - Booking flow: 202 + status, the outbox, the results topic, the DLT.
  - Booking API: POST, GET by id, list, `BOOKING_NOT_FOUND`.
  - Inventory's reservation endpoint and its access rule.
  - Tests table.
  - Trade-offs: drop "booking confirmed before the order is processed" and "no distributed transaction"; add "PENDING window", "a dead letter rejects the booking", "outbox rows grow until the 7-day clean-up".
- [ ] **Step 4: Run** `mvnw -B clean verify`. Expected: exit 0.
- [ ] **Step 5: Commit** scripts and README separately.
