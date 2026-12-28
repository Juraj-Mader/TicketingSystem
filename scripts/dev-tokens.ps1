# Local development helper. Load it with:  . .\scripts\dev-tokens.ps1
# Reads the passwords from .env, gets fresh tokens and defines Test-Api and Show-Token.

$config = @{}
Get-Content (Join-Path $PSScriptRoot "..\.env") |
    Where-Object { $_ -match '^\s*[^#\s][^=]*=' } |
    ForEach-Object { $name, $value = $_ -split '=', 2; $config[$name.Trim()] = $value.Trim() }

$kc = "http://localhost:8091/realms/ticketing-security-realm/protocol/openid-connect/token"

# demo-user via the scripts-only client ticketing-e2e (the browser client ticketing-web has no password login)
$user = (Invoke-RestMethod -Method Post -Uri $kc -Body @{
    grant_type = "password"; client_id = "ticketing-e2e"; client_secret = $config.TICKETING_E2E_CLIENT_SECRET
    username = "demo-user"; password = $config.DEMO_USER_PASSWORD }).access_token

$admin = (Invoke-RestMethod -Method Post -Uri $kc -Body @{
    grant_type = "client_credentials"; client_id = "ticketing-client-id"
    client_secret = $config.TICKETING_CLIENT_SECRET }).access_token

# order-service's own token, for calling inventory directly (e.g. inventory run from the IDE on :8080)
function Get-ServiceToken {
    (Invoke-RestMethod -Method Post -Uri $kc -Body @{
        grant_type = "client_credentials"; client_id = "order-service"
        client_secret = $config.ORDER_SERVICE_CLIENT_SECRET }).access_token
}

function Test-Api($method, $url, $token, $body) {
    $headers = @{}
    if ($token) { $headers.Authorization = "Bearer $token" }
    try { (Invoke-WebRequest -UseBasicParsing -Method $method -Uri $url -Headers $headers -ContentType "application/json" -Body $body).StatusCode }
    catch { [int]$_.Exception.Response.StatusCode }
}

function Show-Token($t) {
    $p = $t.Split('.')[1].Replace('-','+').Replace('_','/')
    while ($p.Length % 4) { $p += '=' }
    [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p)) | ConvertFrom-Json |
        Select-Object iss, sub, aud, preferred_username, @{ n = 'roles'; e = { $_.realm_access.roles -join ', ' } }
}

Write-Host "Ready: `$user (demo-user) and `$admin (machine); Get-ServiceToken gives order-service's token. Tokens expire after 5 minutes, so run this again then."