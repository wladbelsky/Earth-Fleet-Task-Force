# tools/pack_maps.js in the Playwright Docker image (any Node would do): the planet maps to script files and back.
#   powershell -ExecutionPolicy Bypass -File tools/pack_maps.ps1 [--unpack]
$ErrorActionPreference = 'Stop'
$image = 'mcr.microsoft.com/playwright:v1.63.0-noble'
$root = Split-Path -Parent $PSScriptRoot
docker run --rm -v "${root}:/work" -w /work $image node tools/pack_maps.js @args
exit $LASTEXITCODE
