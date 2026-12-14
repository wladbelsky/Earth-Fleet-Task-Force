# Format the project's own JavaScript with Prettier (.prettierrc.json, .prettierignore), in the Playwright Docker image as the tests are.
#   powershell -ExecutionPolicy Bypass -File tools/format.ps1           # format in place
#   powershell -ExecutionPolicy Bypass -File tools/format.ps1 --check   # only report what is not formatted
$ErrorActionPreference = 'Stop'
$image = 'mcr.microsoft.com/playwright:v1.63.0-noble'
$root = Split-Path -Parent $PSScriptRoot
$mode = if ($args -contains '--check') { '--check' } else { '--write' }
$cmd = "npm ci --no-audit --no-fund --loglevel=error && npx prettier $mode 'js/**/*.js' 'tests/**/*.js' 'tools/**/*.js' sw.js"
docker run --rm -e NPM_CONFIG_UPDATE_NOTIFIER=false -v "${root}:/work" -v eftf-node-modules:/work/node_modules -w /work $image bash -c $cmd
exit $LASTEXITCODE
