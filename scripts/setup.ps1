$ErrorActionPreference = "Stop"

Write-Host "Checking Node.js..."
$nodeVersion = node --version
Write-Host "Node.js $nodeVersion"

if (-not (Test-Path ".\package.json")) {
  throw "Run this script from the HireDriver project root."
}

if (-not (Test-Path ".\.env.local")) {
  Copy-Item ".\.env.example" ".\.env.local"
  Write-Host "Created .env.local from .env.example."
} else {
  Write-Host ".env.local already exists and was not overwritten."
}

Write-Host "Installing dependencies..."
npm.cmd install
if ($LASTEXITCODE -ne 0) { throw "npm install failed." }

Write-Host "Setup complete. Replace all Supabase, support, and payment placeholders in .env.local, then run npm.cmd run env:check."
