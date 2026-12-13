# Smaller copies of the planet maps (tools/resize_maps.js) in the Playwright Docker image — no local Node needed.
#   powershell -ExecutionPolicy Bypass -File tools/resize_maps.ps1 [in out width [quality]]
$ErrorActionPreference = 'Stop'
$image = 'mcr.microsoft.com/playwright:v1.63.0-noble'   # the same image as tools/test.ps1
$root = Split-Path -Parent $PSScriptRoot
$quoted = $args | ForEach-Object { "'" + ($_ -replace "'", "'''") + "'" }
docker run --rm --ipc=host -e NPM_CONFIG_UPDATE_NOTIFIER=false -v "${root}:/work" -v eftf-node-modules:/work/node_modules -w /work $image bash -c ('npm ci --no-audit --no-fund --loglevel=error && node tools/resize_maps.js ' + ($quoted -join ' '))
exit $LASTEXITCODE
