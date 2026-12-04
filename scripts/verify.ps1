$ErrorActionPreference = "Stop"

if (-not (Test-Path ".\package.json")) {
  throw "Run this script from the HireDriver project root."
}

$steps = @(
  @("Environment", "env:check"),
  @("Static audit", "static:audit"),
  @("TypeScript", "typecheck"),
  @("ESLint", "lint"),
  @("Production build", "build")
)

foreach ($step in $steps) {
  Write-Host "`n=== $($step[0]) ===" -ForegroundColor Cyan
  npm.cmd run $step[1]
  if ($LASTEXITCODE -ne 0) { throw "$($step[0]) failed." }
}

Write-Host "`nHireDriver verification passed." -ForegroundColor Green
