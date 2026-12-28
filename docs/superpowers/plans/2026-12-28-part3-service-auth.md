# Part 3: Service-to-service auth, PKCE-only web client, public catalogue, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Inventory checks every token. Order-service calls it with its own client-credentials
token. The browser client can't log in with a password. Anyone may read the catalogue through the
gateway, under a per-IP rate limit.

**Architecture:**
- **Keycloak.** Two new confidential clients:
  - `order-service`: service account with role `service`, `aud: inventory-service`
  - `ticketing-e2e`: password grant for scripts only, `aud: ticketing-api`

  `ticketing-web` loses its password grant.
- **inventory-service** becomes a resource server, with the same role converter as the gateway.
- **order-service** fetches and caches its token through Spring Security's `OAuth2ClientHttpRequestInterceptor`.
- **Gateway:**
  - `GET /api/v1/inventory/**` becomes public, with a Bucket4j per-IP limit.
  - `GET /api/v1/booking/**` is for users, with its own per-user limit.
  - `/reservations` is never routed.

**Tech Stack:** Spring Security 7 (resource server + OAuth2 client), Spring Cloud Gateway Server MVC 5 + Bucket4j, Keycloak 26.8.4 realm import, PowerShell 5.1.

**Spec:** `docs/superpowers/specs/2026-12-28-finish-backend-design.md` §4.3, overridden by §8.1
(no device flow; the `ticketing-e2e` client instead), §8.4 (rate limits by method) and §8.5 (only
order-service gets a service client; booking reads the public catalogue without a token).

## Global Constraints

- Branch `service-auth`, cut from `origin/master` at `8bed7a9`. Repo commit style.
- New secrets go only in `.env` / `.env.example`: `ORDER_SERVICE_CLIENT_SECRET` and
  `TICKETING_E2E_CLIENT_SECRET`. The realm file uses `${…}` placeholders, as `TICKETING_CLIENT_SECRET` does.
- Every token is checked for issuer `http://localhost:8091/realms/ticketing-security-realm` (fixed by `KC_HOSTNAME`).
- inventory accepts audiences `ticketing-api` (user and admin tokens forwarded by the gateway) or
  `inventory-service` (service tokens).
- Role names: Keycloak `service` → `Role.SERVICE` (inventory only). The gateway ignores it, and service
  tokens have no `ticketing-api` audience anyway.
- **Rate limits.** Each bucket gets its own key prefix, because Bucket4j buckets are keyed by the
  resolver's string alone:
  - `POST /api/v1/booking`: 5 per user per minute (unchanged)
  - `GET /api/v1/booking/**`: 60 per user per minute
  - `GET /api/v1/inventory/**`: 60 per IP per minute; `X-Forwarded-For` is used only when
    `ticketing.rate-limit.catalogue.trust-forwarded-for=true` (then its last entry)
  - Every 429 is the same ProblemDetail (`code: RATE_LIMITED`, `Retry-After`).
- Keycloak imports the realm only on first start. Local verification runs on fresh Keycloak data
  through a scratch override; the owner's `volume-data/mysql_keycloak_data` is never deleted without asking.

## Review Focus

1. **A 401/403 from inventory treated as "sold out".** `OrderService` swallows every 4xx as a
   rejection, so an auth misconfiguration would silently drop paid-for orders. 401 and 403 must
   propagate (Kafka retries them). Task 3 pins this.
2. **Token fetching outside an HTTP request.** The Kafka listener thread has no servlet request, so
   the client manager must be the service-based one, not the request-based default. Task 3's client
   test calls it with no request bound.
3. **Old realm on an existing Keycloak volume.** New clients never appear, and the e2e token fails.
   The smoke test's realm check must say exactly that.
4. **Spoofed `X-Forwarded-For`** dodging the IP limit when the gateway isn't behind a trusted proxy.
   Task 4 pins that the header is ignored by default.
5. **The reservation path reachable through the gateway** by a pattern quirk (`GET` is now public).
   Task 4 asserts it's denied for anonymous users and admins, and isn't routed.

---

### Task 1: Realm clients and roles

**Files:** Modify `docker/keycloak/realms/ticketing-security-realm-realm.json`, `docker-compose.yml`
(keycloak env), `.env.example` and the owner's `.env` (generated values, never printed).
Test: `apigateway/src/test/java/com/ticketing/gateway/RealmFileTest.java`, which reads the realm
JSON with Jackson.

- [ ] Failing tests:
  - `webClient_hasNoPasswordLogin`: ticketing-web has `directAccessGrantsEnabled=false`, `publicClient=true`, PKCE S256.
  - `orderServiceClient_isServiceAccountForInventory`: confidential; service accounts on; standard,
    direct and implicit off; secret `${ORDER_SERVICE_CLIENT_SECRET}`; audience mapper `inventory-service`.
    Its service-account user has realm role `service`.
  - `e2eClient_isConfidentialPasswordClientForApi`: secret `${TICKETING_E2E_CLIENT_SECRET}`; direct
    grants on; standard flow off; audience `ticketing-api`.
  - `serviceRole_exists`.
- [ ] RED → edit realm, compose and env → GREEN (`mvnw -pl apigateway test -Dtest=RealmFileTest`). Commit.

### Task 2: Inventory checks tokens

**Files:**
- `inventory-service/pom.xml`: + `spring-boot-starter-security-oauth2-resource-server`, test `spring-boot-starter-security-test`.
- New: `security/Role.java` (USER, ADMIN, SERVICE), `security/KeycloakRoleConverter.java` (same as the gateway's), `config/SecurityConfig.java`.
- `application.properties`: issuer, JWKS and audiences.
- Compose: the JWKS URI for inventory.

**Rules:**
- GET `/api/v1/inventory/**`: permitAll
- PUT `/api/v1/inventory/event/*/capacity/*`: ADMIN or SERVICE (order-service still reserves through
  this until Part 4's reservation endpoint)
- PUT `/api/v1/inventory/venue/*/capacity/*`: ADMIN
- health and API docs: public
- everything else: denyAll

- [ ] Failing `InventorySecurityTest` (`@WebMvcTest(InventoryController)`, mocked service, fake JWTs):
  - `anonymous_canReadCatalogue` (200 events, event, venue)
  - `anonymous_cannotChangeCapacity` (401)
  - `service_canReserveEventTickets` (200)
  - `user_cannotChangeCapacity` (403)
  - `admin_canChangeVenueCapacity` (200)
  - `service_cannotChangeVenueCapacity` (403)
  - `otherMethods_areDenied` (DELETE → 401/403)
- [ ] RED → implement → GREEN (`mvnw -pl inventory-service clean verify`, all tests). Commit.

### Task 3: Order-service authenticates to inventory

**Files:**
- `order-service/pom.xml`: + `spring-boot-starter-security-oauth2-client`.
- New `config/InventoryClientConfig.java`:
  - `OAuth2AuthorizedClientManager` = `AuthorizedClientServiceOAuth2AuthorizedClientManager` with client credentials
  - `RestClient inventoryRestClient(RestClient.Builder, OAuth2AuthorizedClientManager, url)` with an
    `OAuth2ClientHttpRequestInterceptor` fixed to registration `inventory`
- New `config/SecurityConfig.java`: health public, everything else denied, since order has no API.
- `InventoryServiceClient` takes the `RestClient`.
- `application.properties`: registration `inventory` (client `order-service`, secret
  `${ORDER_SERVICE_CLIENT_SECRET}`, `client_credentials`, token URI on localhost:8091). Compose
  overrides the token URI to `keycloak:8080` and passes the secret.
- `OrderService`: 401/403 from inventory are rethrown, not treated as rejection.

- [ ] Failing tests:
  - `InventoryServiceClientTest` uses a JDK `HttpServer` as both the token endpoint and inventory:
    - `updateInventory_sendsServiceToken`: Bearer header equals the issued token; the token request
      is `grant_type=client_credentials` with Basic auth for `order-service`
    - `token_isCachedAcrossCalls`: two calls, one token request
  - `OrderServiceTest.inventoryRejectsServiceToken_isRetriedNotRejected`: 401 propagates; no order saved.
- [ ] RED → implement → GREEN (`mvnw -pl order-service clean verify`). Commit.

### Task 4: Gateway, public catalogue and limits by method

**Files:**
- `SecurityConfig`:
  - GET inventory: permitAll
  - GET booking: USER
  - POST booking: USER
  - PUT inventory: ADMIN
  - any path with a `reservations` segment: denyAll, matched first
- New `InventoryRouteConfig` (Java DSL) replaces the YAML route:
  - GET route with the IP limit
  - PUT route plain
  - both exclude `reservations` segments
- `BookingRouteConfig`: POST route at 5/min (`booking-post:<sub>`) and GET route at 60/min (`booking-get:<sub>`).
- Shared `RateLimitProblem` builds the 429 ProblemDetail.
- `application.yml`: `ticketing.rate-limit.catalogue.{capacity: 60, period: 1m, trust-forwarded-for: false}` and `booking-reads`.

- [ ] Failing tests:
  - SecurityConfigTest:
    - `noToken_viewEvents_isAllowed` (replaces the 401 test)
    - `noToken_bookingStatus_returns401`
    - `user_canReadBookings`
    - `reservations_areDeniedForEveryone` (anonymous GET, admin GET, admin POST)
  - `CatalogueRateLimitTest`:
    - `catalogue_overLimit_returns429ProblemDetail`
    - `catalogue_limitIsPerIp`
    - `forwardedFor_isIgnoredByDefault`
  - BookingRateLimitTest: `bookingReads_haveTheirOwnBucket` (a user at their POST limit can still GET)
- [ ] RED → implement → GREEN (`mvnw -pl apigateway clean verify`). Commit.

### Task 5: Scripts, live check on fresh Keycloak data

- `scripts/smoke-test.ps1`:
  - `Get-UserToken` uses `ticketing-e2e` + secret.
  - The realm check also requires `order-service` and `ticketing-e2e` and password login off on
    `ticketing-web`; otherwise it prints the Keycloak reset hint.
  - "anonymous request rejected" becomes "anonymous can read the catalogue" (200) and "anonymous
    booking rejected" (401).
  - New checks:
    - "web client refuses password login"
    - "inventory checks tokens" (curl from inside the gateway container to inventory: anonymous PUT
      401, user 403, order-service token 200 on event 12)
    - "catalogue rate limit" (last: GETs until a 429 with `RATE_LIMITED`)
- `scripts/dev-tokens.ps1`: user token via `ticketing-e2e`; `Get-ServiceToken`.
- [ ] Run the smoke test on the current stack: expect the realm check to FAIL with the reset hint.
- [ ] Bring the stack up with a scratch override that gives keycloak-db a fresh named volume →
  smoke test all PASS. Full `mvnw -B clean verify`. Commit.

### Task 6: README

Update:
- Authentication: who can log in (+ `order-service`, `ticketing-e2e` marked dev/test only)
- access rules: public catalogue, per-method limits, inventory's own rules
- PowerShell tokens
- configuration: the new secrets
- IDE run config: order-service secret
- upgrade note: reset Keycloak data once more
- tests table
- trade-offs: drop "password login enabled" and "service calls not authenticated"; add the e2e client and the IP-limit caveats
- roadmap

Commit.
