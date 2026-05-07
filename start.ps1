$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$bundledPython = Join-Path $env:USERPROFILE ".cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"

if (Test-Path $bundledPython) {
  & $bundledPython (Join-Path $scriptDir "server.py")
  exit $LASTEXITCODE
}

if (Get-Command python -ErrorAction SilentlyContinue) {
  & python (Join-Path $scriptDir "server.py")
  exit $LASTEXITCODE
}

if (Get-Command py -ErrorAction SilentlyContinue) {
  & py (Join-Path $scriptDir "server.py")
  exit $LASTEXITCODE
}

Write-Error "Python nao encontrado. Instale Python 3 ou execute com o runtime empacotado do Codex."
