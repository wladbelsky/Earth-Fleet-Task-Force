# tools/filecheck.js in the Playwright Docker image: the wallpaper opened from a file, as Wallpaper Engine opens it.
#   powershell -ExecutionPolicy Bypass -File tools/filecheck.ps1
$ErrorActionPreference = 'Stop'
$image = 'mcr.microsoft.com/playwright:v1.63.0-noble'
$root = Split-Path -Parent $PSScriptRoot
docker run --rm --ipc=host -e NPM_CONFIG_UPDATE_NOTIFIER=false -v "${root}:/work" -v eftf-node-modules:/work/node_modules -w /work $image bash -c 'npm ci --no-audit --no-fund --loglevel=error && node tools/filecheck.js'
exit $LASTEXITCODE
