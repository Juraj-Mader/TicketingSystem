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

function Get-UserToken($config) {
    Get-Token $realm @{ grant_type = "password"; client_id = "ticketing-web"
                        username = "demo-user"; password = $config.DEMO_USER_PASSWORD }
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
        "MySQL creates the schemas only on an empty volume: run docker compose down, " +
        "docker volume rm ticketingsystem_db-data ticketingsystem_db-logs, then docker compose up -d")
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
    $ok = $r.bruteForceProtected -eq $true -and $r.failureFactor -eq 5 -and "$($r.passwordPolicy)" -like "*length(12)*"
    Assert-Check "keycloak realm hardened" $ok ("realm was imported before the hardening: run docker compose down, " +
        "delete volume-data/mysql_keycloak_data, start again")
}

$user = $null; $admin = $null
Test-Step "tokens issued" {
    $script:user = Get-UserToken $config
    $script:admin = Get-AdminToken $config
    Assert-Check "tokens issued" ([bool]$script:user -and [bool]$script:admin) "Keycloak returned no token"
}
if (-not $user -or -not $admin) {
    Write-Host "Stopping: the remaining checks need tokens." -ForegroundColor Red
    exit 1
}

Test-Step "anonymous request rejected" {
    $r = Invoke-Api GET "/api/v1/inventory/events" $null
    Assert-Check "anonymous request rejected" ($r.Status -eq 401) "expected 401, got $($r.Status)"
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

$capacityBefore = $null
Test-Step "rate limit allows 5" {
    $script:capacityBefore = Get-EventCapacity $user
    $statuses = 1..5 | ForEach-Object { (Invoke-Api POST "/api/v1/booking" $user '{"eventId":1,"ticketCount":1}').Status }
    Assert-Check "rate limit allows 5" (@($statuses | Where-Object { $_ -ne 200 }).Count -eq 0) "statuses: $($statuses -join ', ')"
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

Test-Step "capacity decreased" {
    $after = $null
    for ($i = 0; $i -lt 10; $i++) {
        $after = Get-EventCapacity $user
        if ($after -eq $capacityBefore - 5) { break }
        Start-Sleep -Seconds 1
    }
    Write-Host "     capacity of event 1: $capacityBefore -> $after"
    Assert-Check "capacity decreased" ($after -eq $capacityBefore - 5) "before $capacityBefore, after $after (expected 5 lower)"
}

if ($script:failed -gt 0) {
    Write-Host "$($script:failed) check(s) failed." -ForegroundColor Red
    exit 1
}
Write-Host "All checks passed." -ForegroundColor Green
exit 0
