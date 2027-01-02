# Smoke test for the running stack (docker compose up -d --build first). Run:
#   powershell -ExecutionPolicy Bypass -File .\scripts\smoke-test.ps1
# Prints PASS/FAIL per check and exits 0 only if every check passed. Reads passwords from .env, never prints them.
param(
    [string]$GatewayUrl = "http://localhost:8090",
    [string]$KeycloakUrl = "http://localhost:8091",
    [string]$Realm = "ticketing-security-realm",
    [switch]$SkipWait   # skip the 60 s wait that refills the booking rate limit
)

$ErrorActionPreference = "Stop"
$startedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")   # only log lines from this run count
$composeFile = Join-Path $PSScriptRoot "..\docker-compose.yml"
$script:failed = 0

function Get-Config {
    $config = @{}
    Get-Content (Join-Path $PSScriptRoot "..\.env") |
        Where-Object { $_ -match '^\s*[^#\s][^=]*=' } |
        ForEach-Object { $name, $value = $_ -split '=', 2; $config[$name.Trim()] = $value.Trim() }
    return $config
}

function Get-Token($realmName, $form) {
    (Invoke-RestMethod -Method Post -Body $form `
        -Uri "$KeycloakUrl/realms/$realmName/protocol/openid-connect/token").access_token
}

# demo-user via the scripts-only client (the browser client ticketing-web has no password login)
function Get-UserToken($config) {
    Get-Token $realm @{ grant_type = "password"; client_id = "ticketing-e2e"; client_secret = $config.TICKETING_E2E_CLIENT_SECRET
                        username = "demo-user"; password = $config.DEMO_USER_PASSWORD }
}

# order-service's own token, the one it uses to call inventory
function Get-ServiceToken($config) {
    Get-Token $realm @{ grant_type = "client_credentials"; client_id = "order-service"
                        client_secret = $config.ORDER_SERVICE_CLIENT_SECRET }
}

function Get-AdminToken($config) {
    Get-Token $realm @{ grant_type = "client_credentials"; client_id = "ticketing-client-id"
                        client_secret = $config.TICKETING_CLIENT_SECRET }
}

function Get-KeycloakAdminToken($config) {
    Get-Token "master" @{ grant_type = "password"; client_id = "admin-cli"
                          username = "admin"; password = $config.KEYCLOAK_ADMIN_PASSWORD }
}

# Calls the API and returns status, headers and parsed JSON, also for 4xx/5xx answers
function Invoke-Api($method, $path, $token, $body) {
    $headers = @{}
    if ($token) { $headers.Authorization = "Bearer $token" }
    $url = if ($path -like "http*") { $path } else { "$GatewayUrl$path" }
    try {
        $r = Invoke-WebRequest -UseBasicParsing -Method $method -Uri $url -Headers $headers `
            -ContentType "application/json" -Body $body
        $status = [int]$r.StatusCode; $respHeaders = $r.Headers; $content = $r.Content
    } catch [System.Net.WebException] {
        $resp = $_.Exception.Response
        if ($null -eq $resp) { throw }
        $status = [int]$resp.StatusCode; $respHeaders = $resp.Headers
        # PowerShell 5.1 has often read the error body already; it keeps a copy in ErrorDetails
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) { $content = $_.ErrorDetails.Message }
        else {
            $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
            $content = $reader.ReadToEnd(); $reader.Close()
        }
    }
    $json = $null
    if ($content) { try { $json = $content | ConvertFrom-Json } catch { } }
    return @{ Status = $status; Headers = $respHeaders; Json = $json }
}

function Assert-Check($name, [bool]$ok, $detail) {
    if ($ok) { Write-Host "PASS $name" -ForegroundColor Green }
    else { Write-Host "FAIL ${name}: $detail" -ForegroundColor Red; $script:failed++ }
}

# Runs one check; an exception (e.g. stack not running) counts as a failure, not a crash
function Test-Step($name, [scriptblock]$body) {
    try { & $body } catch { Assert-Check $name $false $_.Exception.Message }
}

function Get-EventCapacity($token) {
    (Invoke-Api GET "/api/v1/inventory/event/1" $token).Json.capacity
}

# Calls inventory directly from inside Docker's network (it has no public port), returns the HTTP status.
# A JSON body goes in on stdin: Windows PowerShell 5.1 mangles double quotes inside arguments to native programs.
function Invoke-Inventory($method, $path, $token, $body) {
    $curlArgs = @("-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", $method)
    if ($token) { $curlArgs += @("-H", "Authorization: Bearer $token") }
    if ($body) { $curlArgs += @("-H", "Content-Type: application/json", "--data-binary", "@-") } else { $body = "" }
    $ErrorActionPreference = "Continue"
    $status = $body | docker compose -f $composeFile exec -T api-gateway curl @curlArgs "http://inventory-service:8080$path" 2>$null
    $ErrorActionPreference = "Stop"
    return "$status"
}

function New-Booking($token, $tickets) {
    Invoke-Api POST "/api/v1/booking" $token "{`"eventId`":1,`"ticketCount`":$tickets}"
}

# Bookings finish in the background (booking -> Kafka -> order -> inventory -> Kafka -> booking): waits for a final status
function Wait-BookingFinished($token, $bookingId) {
    $r = $null
    for ($i = 0; $i -lt 30; $i++) {
        $r = Invoke-Api GET "/api/v1/booking/$bookingId" $token
        if ($r.Json.status -and $r.Json.status -notin "PENDING", "CANCELLING") { break }
        Start-Sleep -Seconds 1
    }
    return $r
}

$config = Get-Config

# Database per service: each service user may only reach its own schema
Test-Step "service users own one schema each" {
    # The query goes in on stdin and the password via MYSQL_PWD: Windows PowerShell 5.1 mangles
    # double quotes inside arguments to native programs
    $query = "SELECT CONCAT(user, '=', db) FROM mysql.db WHERE user LIKE '%\\_svc' ORDER BY user;"
    $ErrorActionPreference = "Continue"
    $rows = @($query | docker compose -f $composeFile exec -T mysql sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot -N' 2>$null)
    $ErrorActionPreference = "Stop"
    $grants = ($rows | Where-Object { $_ }) -join ", "
    $expected = "booking_svc=booking, inventory_svc=inventory, order_svc=orders"
    Assert-Check "service users own one schema each" ($grants -eq $expected) ("expected '$expected', got '$grants'. " +
        "MySQL creates the schemas only on an empty volume: run docker compose down -v, " +
        "then docker compose up -d (deletes the local MySQL data, not Keycloak's)")
}

Test-Step "keycloak realm hardened" {
    $kcAdmin = Get-KeycloakAdminToken $config
    $found = Invoke-Api GET "$KeycloakUrl/admin/realms/$realm" $kcAdmin
    if ($found.Status -eq 404) {
        Assert-Check "keycloak realm hardened" $false ("realm '$realm' is missing: the import probably failed. Check " +
            "'docker compose logs keycloak' and that DEMO_USER_PASSWORD in .env has 12+ characters")
        return
    }
    $r = $found.Json
    $hardened = $r.bruteForceProtected -eq $true -and $r.failureFactor -eq 5 -and "$($r.passwordPolicy)" -like "*length(12)*"
    # Service auth: order-service and the scripts-only client exist, the browser client has no password login
    $clients = @{}
    foreach ($id in "ticketing-web", "order-service", "ticketing-e2e") {
        $clients[$id] = @((Invoke-Api GET "$KeycloakUrl/admin/realms/$realm/clients?clientId=$id" $kcAdmin).Json)[0]
    }
    $serviceAuth = $clients["order-service"] -and $clients["ticketing-e2e"] -and
        $clients["ticketing-web"].directAccessGrantsEnabled -eq $false
    Assert-Check "keycloak realm hardened" ($hardened -and $serviceAuth) ("realm was imported from an older realm file " +
        "(hardening: $hardened, service clients: $serviceAuth). Keycloak imports it only on the first start: run " +
        "docker compose down, delete volume-data/mysql_keycloak_data, start again")
}

$user = $null; $admin = $null; $service = $null
Test-Step "tokens issued" {
    $script:user = Get-UserToken $config
    $script:admin = Get-AdminToken $config
    $script:service = Get-ServiceToken $config
    Assert-Check "tokens issued" ([bool]$script:user -and [bool]$script:admin -and [bool]$script:service) `
        "Keycloak returned no token"
}
if (-not $user -or -not $admin -or -not $service) {
    Write-Host "Stopping: the remaining checks need tokens." -ForegroundColor Red
    exit 1
}

Test-Step "web client refuses password login" {
    $status = 200
    try {
        Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$KeycloakUrl/realms/$realm/protocol/openid-connect/token" `
            -Body @{ grant_type = "password"; client_id = "ticketing-web"; username = "demo-user"
                     password = $config.DEMO_USER_PASSWORD } | Out-Null
    } catch [System.Net.WebException] {
        $status = [int]$_.Exception.Response.StatusCode
    }
    Assert-Check "web client refuses password login" ($status -in 400, 401) "expected 400 or 401, got $status"
}

Test-Step "anonymous can read the catalogue" {
    $r = Invoke-Api GET "/api/v1/inventory/events" $null
    Assert-Check "anonymous can read the catalogue" ($r.Status -eq 200) "expected 200, got $($r.Status)"
}

Test-Step "anonymous booking rejected" {
    $r = Invoke-Api POST "/api/v1/booking" $null '{"eventId":1,"ticketCount":1}'
    Assert-Check "anonymous booking rejected" ($r.Status -eq 401) "expected 401, got $($r.Status)"
}

# Inventory checks tokens itself. The reservation names an event that does not exist, so nothing changes: the
# order-service token gets past the security check and inventory answers 404. Changing capacity is admin-only.
Test-Step "inventory checks tokens" {
    $path = "/api/v1/inventory/event/999999/reservations"
    $body = "{`"bookingId`":`"$([guid]::NewGuid())`",`"tickets`":1}"
    $anonymous = Invoke-Inventory POST $path $null $body
    $asUser = Invoke-Inventory POST $path $user $body
    $asService = Invoke-Inventory POST $path $service $body
    $capacityAsService = Invoke-Inventory PUT "/api/v1/inventory/event/999999/capacity" $service '{"totalCapacity":1}'
    Assert-Check "inventory checks tokens" ($anonymous -eq "401" -and $asUser -eq "403" -and $asService -eq "404" -and
        $capacityAsService -eq "403") ("reserve: anonymous $anonymous (expected 401), user $asUser (expected 403), " +
        "order-service $asService (expected 404); change capacity as order-service: $capacityAsService (expected 403)")
}

Test-Step "user can list events" {
    $r = Invoke-Api GET "/api/v1/inventory/events" $user
    $hasEvent1 = @($r.Json | Where-Object { $_.eventId -eq 1 }).Count -eq 1
    $categorised = @($r.Json | Where-Object { $_.category -and $_.startsAt }).Count
    Assert-Check "user can list events" ($r.Status -eq 200 -and $hasEvent1 -and $categorised -ge 12) `
        "status $($r.Status), event 1 found: $hasEvent1, events with category and start: $categorised (expected 12+)"
}

Test-Step "booking over 10 tickets rejected" {
    $r = Invoke-Api POST "/api/v1/booking" $user '{"eventId":1,"ticketCount":11}'
    Assert-Check "booking over 10 tickets rejected" ($r.Status -eq 400 -and $r.Json.code -eq "VALIDATION_FAILED") `
        "status $($r.Status), code $($r.Json.code)"
}

if (-not $SkipWait) {
    Write-Host "Waiting 60 s so the booking rate limit is full again..."
    Start-Sleep -Seconds 60
}

# Five bookings fit in one minute: the first (2 tickets) is checked in detail, the other four (1 ticket each)
# fill the rate limit, so 6 tickets in all
$capacityBefore = $null; $firstBooking = $null; $bookingIds = @()
Test-Step "booking accepted" {
    $script:capacityBefore = Get-EventCapacity $user
    $r = New-Booking $user 2
    $script:firstBooking = $r.Json.bookingId
    if ($script:firstBooking) { $script:bookingIds += $script:firstBooking }
    $location = "$($r.Headers['Location'])"
    $ok = $r.Status -eq 202 -and $r.Json.status -eq "PENDING" -and $location -eq "/api/v1/booking/$($r.Json.bookingId)"
    Assert-Check "booking accepted" $ok "status $($r.Status), booking status $($r.Json.status), Location '$location'"
}

Test-Step "rate limit allows 5" {
    $statuses = 1..4 | ForEach-Object {
        $r = New-Booking $user 1
        if ($r.Json.bookingId) { $script:bookingIds += $r.Json.bookingId }
        $r.Status
    }
    Assert-Check "rate limit allows 5" (@($statuses | Where-Object { $_ -ne 202 }).Count -eq 0) `
        "statuses of bookings 2-5: $($statuses -join ', ') (expected 202)"
}

Test-Step "rate limit blocks the 6th" {
    $r = Invoke-Api POST "/api/v1/booking" $user '{"eventId":1,"ticketCount":1}'
    $ok = $r.Status -eq 429 -and $r.Json.code -eq "RATE_LIMITED" -and "$($r.Headers['Retry-After'])" -eq "12" `
        -and "$($r.Headers['Content-Type'])" -like "application/problem+json*"
    Assert-Check "rate limit blocks the 6th" $ok ("status $($r.Status), code $($r.Json.code), " +
        "Retry-After $($r.Headers['Retry-After']), Content-Type $($r.Headers['Content-Type'])")
}

Test-Step "admin cannot book" {
    $r = Invoke-Api POST "/api/v1/booking" $admin '{"eventId":1,"ticketCount":1}'
    Assert-Check "admin cannot book" ($r.Status -eq 403) "expected 403, got $($r.Status)"
}

Test-Step "security log written" {
    # Docker writes warnings to stderr, which PowerShell 5.1 would turn into an error under "Stop"
    $ErrorActionPreference = "Continue"
    $log = (docker compose -f $composeFile logs --since $startedAt api-gateway 2>$null) -join "`n"
    $ErrorActionPreference = "Stop"
    $has401 = $log -match "SECURITY.*status=401"
    $has403 = $log -match "SECURITY.*status=403"
    Assert-Check "security log written" ($has401 -and $has403) "401 line: $has401, 403 line: $has403"
}

Test-Step "booking confirmed" {
    if (-not $firstBooking) { Assert-Check "booking confirmed" $false "no booking was accepted"; return }
    $r = Wait-BookingFinished $user $firstBooking
    Assert-Check "booking confirmed" ($r.Json.status -eq "CONFIRMED" -and $r.Json.ticketCount -eq 2) `
        "booking $firstBooking is $($r.Json.status) $($r.Json.reason) with $($r.Json.ticketCount) tickets (expected CONFIRMED, 2)"
}

# Each booking reserves its tickets exactly once, even if Kafka delivers it twice
Test-Step "capacity dropped by exactly the booked tickets" {
    $statuses = @($bookingIds | ForEach-Object { (Wait-BookingFinished $user $_).Json.status })
    $after = Get-EventCapacity $user
    Write-Host "     capacity of event 1: $capacityBefore -> $after"
    $ok = $statuses.Count -eq 5 -and @($statuses | Where-Object { $_ -ne "CONFIRMED" }).Count -eq 0 -and
        $after -eq $capacityBefore - 6
    Assert-Check "capacity dropped by exactly the booked tickets" $ok `
        "statuses: $($statuses -join ', '); capacity before $capacityBefore, after $after (expected 6 lower)"
}

# Cancelling gives the tickets back exactly once, also when it is asked twice
Test-Step "cancelled booking returns its tickets once" {
    if (-not $firstBooking) { Assert-Check "cancelled booking returns its tickets once" $false "no booking was accepted"; return }
    $before = Get-EventCapacity $user
    $first = Invoke-Api POST "/api/v1/booking/$firstBooking/cancellation" $user
    $second = Invoke-Api POST "/api/v1/booking/$firstBooking/cancellation" $user
    $final = (Wait-BookingFinished $user $firstBooking).Json.status
    $after = Get-EventCapacity $user
    Write-Host "     capacity of event 1: $before -> $after"
    $ok = $first.Status -eq 202 -and $first.Json.status -eq "CANCELLING" -and $second.Status -eq 202 -and
        $final -eq "CANCELLED" -and $after -eq $before + 2
    Assert-Check "cancelled booking returns its tickets once" $ok ("statuses $($first.Status) and $($second.Status), " +
        "booking $($first.Json.status) then $final; capacity before $before, after $after (expected 2 higher)")
}

Test-Step "unknown booking is 404" {
    $r = Invoke-Api GET "/api/v1/booking/$([guid]::NewGuid())" $user
    Assert-Check "unknown booking is 404" ($r.Status -eq 404 -and $r.Json.code -eq "BOOKING_NOT_FOUND") `
        "status $($r.Status), code $($r.Json.code)"
}

Test-Step "my bookings lists them, newest first" {
    $r = Invoke-Api GET "/api/v1/booking?page=0&size=5" $user
    $ids = @($r.Json.items | ForEach-Object { $_.bookingId })
    $times = @($r.Json.items | ForEach-Object { [DateTimeOffset]::Parse($_.createdAt) })
    $newestFirst = $true
    for ($i = 1; $i -lt $times.Count; $i++) { if ($times[$i] -gt $times[$i - 1]) { $newestFirst = $false } }
    $ok = $r.Status -eq 200 -and $ids.Count -eq 5 -and $bookingIds.Count -eq 5 -and
        $ids[0] -eq $bookingIds[4] -and $ids[4] -eq $bookingIds[0] -and $newestFirst
    Assert-Check "my bookings lists them, newest first" $ok ("status $($r.Status), first $($ids[0]) (expected " +
        "$($bookingIds[4])), last $($ids[4]) (expected $($bookingIds[0])), newest first: $newestFirst")
}

# Last, because it uses up this machine's catalogue requests for about a minute
Test-Step "catalogue rate limit" {
    $r = $null
    for ($i = 0; $i -lt 70; $i++) {
        $r = Invoke-Api GET "/api/v1/inventory/events" $null
        if ($r.Status -ne 200) { break }
    }
    $ok = $r.Status -eq 429 -and $r.Json.code -eq "RATE_LIMITED" -and "$($r.Headers['Retry-After'])" -eq "1"
    Assert-Check "catalogue rate limit" $ok ("after $i more requests: status $($r.Status), code $($r.Json.code), " +
        "Retry-After $($r.Headers['Retry-After'])")
}

if ($script:failed -gt 0) {
    Write-Host "$($script:failed) check(s) failed." -ForegroundColor Red
    exit 1
}
Write-Host "All checks passed." -ForegroundColor Green
exit 0
