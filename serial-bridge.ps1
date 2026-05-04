param(
  [string]$Port = "COM3",
  [int]$Baud = 115200,
  [string]$Server = "http://localhost:3000"
)

$serial = New-Object System.IO.Ports.SerialPort $Port, $Baud, "None", 8, "One"
$serial.ReadTimeout = 500
$serial.Open()

Write-Host "Serial bridge listening on $Port at $Baud baud."
Write-Host "Send: launch:notepad, action:lock, or just notepad"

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

    if ($line.StartsWith("action:")) {
      $action = $line.Substring(7).Trim()
      Invoke-RestMethod -Uri "$Server/api/action" -Method Post -ContentType "application/json" -Body (@{ action = $action } | ConvertTo-Json -Compress) | Out-Null
      Write-Host "Action $action"
      continue
    }

    if ($line.StartsWith("launch:")) {
      $appId = $line.Substring(7).Trim()
    } else {
      $appId = $line
    }

    Invoke-RestMethod -Uri "$Server/api/launch" -Method Post -ContentType "application/json" -Body (@{ id = $appId } | ConvertTo-Json -Compress) | Out-Null
    Write-Host "Launch $appId"
  }
} finally {
  if ($serial.IsOpen) {
    $serial.Close()
  }
}
