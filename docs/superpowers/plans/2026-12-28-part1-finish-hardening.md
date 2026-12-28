# Part 1: Finish the OWASP hardening, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Document the 8 hardening commits on `owasp-hardening`, prove them with the full test suite and a live smoke test against the Compose stack, and get the branch ready for a PR to `master`.

**Architecture:** No production code changes. The README gets the missing documentation; a new
reusable PowerShell smoke test (`scripts/smoke-test.ps1`) checks the running stack end to end.
Parts 3 and 4 will extend it.

**Tech Stack:** Maven wrapper, JUnit 5 / Testcontainers, Docker Compose, PowerShell 5.1.

**Spec:** `docs/superpowers/specs/2026-12-28-finish-backend-design.md` §4.1 (+ §8.4: the
5-per-minute limit is documented as applying to creating bookings).

## Global Constraints

- Branch: `owasp-hardening`. Commit messages: past tense, one change each, the repo's style
  (e.g. "Documented …", "Added …"), ending with the Co-Authored-By trailer.
- README tone: short sentences and tables, like the existing README. No marketing words.
- Scripts must run in Windows PowerShell 5.1 (no `&&`, no `?:`, no `??`).
- Nothing is pushed or opened as a PR without the owner's explicit OK.
- Secrets are never printed: scripts read `.env` but don't echo values.

## Review Focus

1. **A stale Keycloak volume.** `volume-data/mysql_keycloak_data` keeps the realm from its first
   import, so brute-force protection and the password policy may not be active on this machine.
   The smoke test must check the realm's live settings (`bruteForceProtected`, `passwordPolicy`)
   through the admin API and fail with a clear "reset the Keycloak volume" message, not pass
   silently.
2. **Rate-limit state left over from earlier runs.** Buckets refill one token every 12 s, so a
   rerun within a minute would start with fewer than 5. The smoke test waits for a full bucket
   (or restarts the gateway) before counting, so its "5 OK then 429" check is reliable.
3. **Seats used up by the smoke test.** Each run books tickets on event 1, which has 22,000
   seats. Book 1 ticket per request, and print the capacity before and after.
4. **README commands must work as copied** on Windows PowerShell (Postman and curl examples stay
   valid; new commands are PowerShell).
5. **A token expiring mid-run.** Tokens live 5 minutes; the smoke test fetches fresh ones at the
   start and finishes well within that time.

---

### Task 1: Smoke test for the running stack

**Files:**
- Create: `scripts/smoke-test.ps1`

**Interfaces:**
- Produces: `.\scripts\smoke-test.ps1 [-GatewayUrl http://localhost:8090] [-KeycloakUrl http://localhost:8091]`.
  It prints one line per check as `PASS <name>` or `FAIL <name>: <detail>`, and exits 0 only if
  every check passed. Internal helpers (reused by Parts 3–4): `Get-Config` (reads `.env` into a
  hashtable), `Get-UserToken`, `Get-AdminToken`, `Invoke-Api($method, $path, $token, $body)` →
  `@{ Status = [int]; Headers; Json }`, `Assert-Check($name, [bool]$ok, $detail)`.

- [ ] **Step 1: Write the script with these checks, in order**
  1. `keycloak realm hardened`: an admin-cli token (admin / `KEYCLOAK_ADMIN_PASSWORD`, master realm)
     → `GET /admin/realms/ticketing-security-realm` has `bruteForceProtected = true`,
     `failureFactor = 5` and `passwordPolicy` containing `length(12)`. On failure the detail says:
     "realm was imported before the hardening: run docker compose down, delete
     volume-data/mysql_keycloak_data, start again".
  2. `anonymous request rejected`: `GET /api/v1/inventory/events` without a token → 401.
  3. `user can list events`: same with the user token → 200, and the JSON array contains event 1.
  4. `booking over 10 tickets rejected`: `POST /api/v1/booking {"eventId":1,"ticketCount":11}` →
     400, `code = VALIDATION_FAILED`.
  5. `rate limit allows 5`: wait until the bucket is full (sleep 60 s once, unless `-SkipWait`),
     then 5 × `POST /api/v1/booking {"eventId":1,"ticketCount":1}` → each 200.
  6. `rate limit blocks the 6th`: 6th → 429, `code = RATE_LIMITED`, header `Retry-After = 12`,
     content type `application/problem+json`.
  7. `admin cannot book`: the admin token → `POST /api/v1/booking` → 403.
  8. `security log written`: `docker compose logs --since 5m api-gateway` contains a line with
     `SECURITY` and `status=401` and one with `status=403`.
  9. `capacity decreased`: event 1 capacity read before check 5 and again after (poll up to 10 s,
     since order-service is async) is exactly 5 lower.

- [ ] **Step 2: Run it against a stack that is down to see it fail cleanly**

Run: `.\scripts\smoke-test.ps1 -SkipWait`
Expected: `FAIL keycloak realm hardened: …connection…` (or similar), exit code 1, no exception
stack trace.

- [ ] **Step 3: Commit**

```powershell
git add -- scripts/smoke-test.ps1
git commit -m "Added a smoke test for the running stack" -- scripts/smoke-test.ps1
```

### Task 2: Full test suite and live smoke run

**Files:** none changed unless a check fails (then fix the root cause in that task's scope, with
its own commit).

- [ ] **Step 1: Run every module's tests (Docker Desktop running)**

Run: `.\mvnw clean verify`
Expected: `BUILD SUCCESS`, and the reactor lists all 5 modules as SUCCESS.

- [ ] **Step 2: Start the whole stack from this branch**

Run: `docker compose up -d --build`, then wait until `docker compose ps` shows the four services
`healthy`.
Expected: all containers running; `GET http://localhost:8090/actuator/health/readiness` → 200.

- [ ] **Step 3: Run the smoke test**

Run: `.\scripts\smoke-test.ps1`
Expected: 9 × `PASS`, exit code 0. If check 1 fails with the stale-realm message, ask the owner
before deleting `volume-data/mysql_keycloak_data` (it deletes local Keycloak data).

### Task 3: Document the hardening in the README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Make these edits**
  - **Features table:** new rows for *Rate limiting* (5 bookings per user per minute, Bucket4j at
    the gateway, 429 ProblemDetail + `Retry-After`), *Ticket limit* (max 10 per booking, Bean
    Validation `@Max`), *Login protection* (Keycloak brute-force lockout after 5 failures, password
    policy of at least 12 characters and not the username, login and admin events recorded), and
    *Security log* (every 401/403 at the gateway logged to the `SECURITY` logger with user, method,
    path and IP; line breaks stripped against log forging).
  - **Configuration section:** note that `DEMO_USER_PASSWORD` must be at least 12 characters
    (password policy).
  - **Access rules:** a line under the table explaining the booking limit (per user, per gateway
    instance, refills 1 every 12 s).
  - **Error table:** add `429 | RATE_LIMITED | more than 5 bookings in a minute (gateway); see Retry-After`.
    Mention that the 400 row now includes `ticketCount` > 10.
  - **Tech stack:** add Bucket4j (Caffeine); Keycloak 26.8.4; MySQL 8.4 for Keycloak's database.
  - **Monitoring:** a "Security log" subsection with the PowerShell command
    `docker compose logs api-gateway | Select-String SECURITY` and one example line.
  - **Running locally:** an "Upgrading from an older checkout" note. Keycloak imports the realm only
    on its first start, so after these changes delete `volume-data/mysql_keycloak_data` once.
  - **Tests table:** add the gateway rate-limit test and the booking controller's ticket-limit
    case. Add a row for `scripts/smoke-test.ps1` (needs the running stack).
  - **Known trade-offs:** add "rate limits live in memory per gateway instance".
  - **Roadmap:** add `- [x] OWASP hardening: rate limiting, ticket limit, Keycloak brute-force protection and password policy, security log, Keycloak 26 upgrade`.

- [ ] **Step 2: Check that every command in the edited sections runs as written**

Run the new PowerShell commands from the README once against the running stack.
Expected: they work unchanged.

- [ ] **Step 3: Commit**

```powershell
git add -- README.md
git commit -m "Documented the OWASP hardening in README" -- README.md
```

### Task 4: Ready the PR (owner's OK required)

- [ ] **Step 1: Ask the owner whether to push `owasp-hardening` and open a PR to `master`**
- [ ] **Step 2: On yes:** `git push -u origin owasp-hardening`; `gh pr create --base master
  --title "OWASP hardening" --body …` (summary of the 8 changes, test evidence: `mvnw verify` and
  the smoke test output; ends with the Claude Code line).
- [ ] **Step 3: Merge only on a separate yes**, then Part 2 starts from the updated `master`.
