$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$url = "http://127.0.0.1:8080"
$healthUrl = "$url/api/health"
$bundledPython = Join-Path $env:USERPROFILE ".cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"

function Test-ClinicServer {
  try {
    Invoke-RestMethod -Uri $healthUrl -TimeoutSec 2 | Out-Null
    return $true
  } catch {
    return $false
  }
}

if (-not (Test-ClinicServer)) {
  if (Test-Path $bundledPython) {
    $python = $bundledPython
  } elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $python = "python"
  } elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $python = "py"
  } else {
    Write-Host "Python nao encontrado. Abra o arquivo README.md para ver as instrucoes."
    Read-Host "Pressione ENTER para sair"
    exit 1
  }

  Start-Process -FilePath $python -ArgumentList @("server.py") -WorkingDirectory $scriptDir -WindowStyle Hidden

  $started = $false
  for ($i = 0; $i -lt 12; $i++) {
    Start-Sleep -Milliseconds 700
    if (Test-ClinicServer) {
      $started = $true
      break
    }
  }

  if (-not $started) {
    Write-Host "Nao consegui iniciar o servidor automaticamente."
    Write-Host "Tente executar start.ps1 manualmente."
    Read-Host "Pressione ENTER para sair"
    exit 1
  }
}

Start-Process $url
