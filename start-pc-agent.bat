@echo off
echo.
echo Tip: Close Arduino Serial Monitor / Serial Plotter before starting.
echo.
set /p COMPORT=ESP32 COM port (example COM3): 
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0pc-agent.ps1" -Port %COMPORT% -Baud 115200
pause
