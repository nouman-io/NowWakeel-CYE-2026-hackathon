$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root '.venv/Scripts/python.exe'
Push-Location (Join-Path $root 'services/api')
try {
    & $python -m uvicorn app.main:create_app --factory --host localhost --port 8000 --no-access-log
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
