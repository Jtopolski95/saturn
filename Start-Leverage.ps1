# Launch Leverage from PowerShell on Windows.
# From this folder:  powershell -ExecutionPolicy Bypass -File .\Start-Leverage.ps1
# The Mac file Start Leverage.command is unchanged.

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

function Add-NodeToPath {
  $candidates = @(
    'C:\Program Files\nodejs',
    'C:\Program Files (x86)\nodejs',
    (Join-Path $env:LOCALAPPDATA 'Programs\nodejs')
  )
  foreach ($dir in $candidates) {
    if (Test-Path -LiteralPath (Join-Path $dir 'node.exe')) {
      $env:PATH = "$dir;$env:PATH"
      return
    }
  }
}

function Test-CommandAvailable([string]$Name) {
  return [bool](Get-Command $Name -ErrorAction SilentlyContinue)
}

function Test-PortFree([int]$Port) {
  $listeners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
  return $listeners.Count -eq 0
}

function Test-LoginReady([string]$Url) {
  try {
    $response = Invoke-WebRequest -Uri "$Url/login" -UseBasicParsing -TimeoutSec 2
    return $response.StatusCode -ge 200 -and $response.StatusCode -lt 400
  } catch {
    return $false
  }
}

Add-NodeToPath

if (-not (Test-CommandAvailable 'node') -or -not (Test-CommandAvailable 'npm')) {
  Write-Host 'Node.js is not on the PATH. Install it from https://nodejs.org and run this script again.'
  exit 1
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'data'))) {
  New-Item -ItemType Directory -Path (Join-Path $PSScriptRoot 'data') | Out-Null
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules\next'))) {
  Write-Host 'Installing Leverage. The first run takes a minute.'
  npm install
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

$port = $null
foreach ($candidate in 3000, 3210) {
  $url = "http://127.0.0.1:$candidate"
  if (Test-LoginReady $url) {
    Write-Host "Leverage is already running at $url"
    Start-Process $url
    exit 0
  }
  if (Test-PortFree $candidate) {
    $port = $candidate
    break
  }
}

if (-not $port) {
  $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  $listener.Start()
  $port = $listener.LocalEndpoint.Port
  $listener.Stop()
}

$url = "http://127.0.0.1:$port"
Write-Host "Starting Leverage at $url"

$npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npmCmd) { $npmCmd = Get-Command npm }
$stdoutLog = Join-Path $PSScriptRoot 'data\dev.log'
$stderrLog = Join-Path $PSScriptRoot 'data\dev.err.log'
$proc = Start-Process -FilePath $npmCmd.Source -ArgumentList @('run', 'dev', '--', '--hostname', '127.0.0.1', '--port', "$port") -WorkingDirectory $PSScriptRoot -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog -PassThru -WindowStyle Hidden

$ready = $false
for ($i = 0; $i -lt 40; $i++) {
  if (Test-LoginReady $url) {
    $ready = $true
    break
  }
  if ($proc.HasExited) { break }
  Start-Sleep -Seconds 1
}

if (-not $ready) {
  Write-Host 'Leverage did not start. The last lines of data\dev.log:'
  foreach ($path in @($stdoutLog, $stderrLog)) {
    if (Test-Path -LiteralPath $path) {
      Get-Content -LiteralPath $path -Tail 40
    }
  }
  exit 1
}

Start-Process $url
Write-Host "Leverage is at $url"
