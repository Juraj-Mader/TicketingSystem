# Creates .env from .env.example with a random secret for every empty value. Run once, before the first start:
#   powershell -ExecutionPolicy Bypass -File .\scripts\create-env.ps1
# Never touches an existing .env: MySQL and Keycloak keep the passwords from their first start.
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$target = Join-Path $root ".env"

if (Test-Path -LiteralPath $target) {
    Write-Host ".env already exists, nothing changed."
    exit 0
}

# 32 hex characters: safe in Compose, SQL and URLs, and long enough for Keycloak's 12-character rule
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
function New-Secret {
    $bytes = New-Object byte[] 16
    $rng.GetBytes($bytes)
    -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

$lines = Get-Content -LiteralPath (Join-Path $root ".env.example") | ForEach-Object {
    if ($_ -match '^[A-Z0-9_]+=\s*$') { $_.Trim() + (New-Secret) } else { $_ }
}
[System.IO.File]::WriteAllLines($target, [string[]]$lines)   # UTF-8 without BOM
Write-Host "Created .env with random secrets."
