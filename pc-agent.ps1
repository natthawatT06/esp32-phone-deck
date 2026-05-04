param(
  [string]$Port = "COM3",
  [int]$Baud = 115200,
  [string]$AppsFile = ".\config\apps.json"
)

function Read-Apps {
  if (-not (Test-Path $AppsFile)) {
    throw "Apps file not found: $AppsFile"
  }

  $apps = Get-Content -Path $AppsFile -Raw | ConvertFrom-Json
  $map = @{}
  foreach ($app in $apps) {
    $map[$app.id] = $app
  }
  return $map
}

function Start-AppCommand {
  param([string]$Command)
  Start-Process -FilePath "cmd.exe" -ArgumentList "/d", "/s", "/c", "start", "`"`"", $Command -WindowStyle Hidden
}

function Invoke-DeckAction {
  param([string]$Action)

  switch ($Action) {
    "start" {
      $wshell = New-Object -ComObject wscript.shell
      $wshell.SendKeys("^{ESC}")
    }
    "desktop" {
      $shell = New-Object -ComObject Shell.Application
      $shell.ToggleDesktop()
    }
    "refresh" {
      $wshell = New-Object -ComObject wscript.shell
      $wshell.SendKeys("{F5}")
    }
    "close" {
      $wshell = New-Object -ComObject wscript.shell
      $wshell.SendKeys("%{F4}")
    }
    "lock" {
      rundll32.exe user32.dll,LockWorkStation
    }
    default {
      Write-Host "Unknown action: $Action"
    }
  }
}

$apps = Read-Apps
$serial = New-Object System.IO.Ports.SerialPort $Port, $Baud, "None", 8, "One"
$serial.ReadTimeout = 500

try {
  $serial.Open()
} catch {
  Write-Host ""
  Write-Host "Cannot open $Port."
  Write-Host "Most likely another program is using it."
  Write-Host ""
  Write-Host "Close Arduino Serial Monitor, Serial Plotter, PlatformIO monitor, PuTTY, or any other COM tool."
  Write-Host "Then unplug/replug the ESP32 and run this agent again."
  Write-Host ""
  Write-Host "Original error: $($_.Exception.Message)"
  exit 1
}

Write-Host "PC agent listening on $Port at $Baud baud."
Write-Host "ESP32 should send lines like launch:notepad or action:lock."

try {
  while ($true) {
    try {
      $line = $serial.ReadLine().Trim()
    } catch [System.TimeoutException] {
      continue
    }

    if ([string]::IsNullOrWhiteSpace($line)) {
      continue
    }

    Write-Host "ESP32 > $line"

    if ($line.StartsWith("info:")) {
      Write-Host $line.Substring(5).Trim()
      continue
    }

    if ($line -match "^\.+$") {
      continue
    }

    if ($line.StartsWith("action:")) {
      Invoke-DeckAction $line.Substring(7).Trim()
      continue
    }

    if ($line.StartsWith("launch:")) {
      $appId = $line.Substring(7).Trim()
    } else {
      $appId = $line
    }

    if (-not $apps.ContainsKey($appId)) {
      Write-Host "Unknown app: $appId"
      continue
    }

    Start-AppCommand $apps[$appId].command
    Write-Host "Launched $($apps[$appId].name)"
  }
} finally {
  if ($serial.IsOpen) {
    $serial.Close()
  }
}
