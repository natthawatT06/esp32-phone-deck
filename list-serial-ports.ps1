Write-Host "Available serial ports:"
Write-Host ""

$ports = [System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object
if (-not $ports) {
  Write-Host "No serial ports found."
  exit 0
}

foreach ($port in $ports) {
  Write-Host $port
}

Write-Host ""
Write-Host "If the ESP32 port is busy, close Arduino Serial Monitor / Serial Plotter first."
