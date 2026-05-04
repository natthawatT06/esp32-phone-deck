# esp32-phone-deck

Use an ESP32 and a phone as a deck-style controller for launching apps on a Windows PC.

```text
Phone browser -> ESP32 web hub -> USB Serial -> Windows PC agent -> launch app
```

The ESP32 hosts the phone UI. The Windows PC does not need to host a web page; it only listens to serial commands from the ESP32.

## Quick Start

1. Open `esp32_hub.ino` in Arduino IDE.
2. Set your Wi-Fi name and password:

```cpp
const char* WIFI_NAME = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
```

3. Upload the sketch to your ESP32.
4. Keep the ESP32 connected to the Windows PC over USB.
5. Close Arduino Serial Monitor / Serial Plotter.
6. Run `start-pc-agent.bat`.
7. Type the ESP32 COM port, for example `COM16`.
8. Open the IP shown by the PC agent on your phone, for example `http://192.168.1.50`.

Tap a button on the phone. The ESP32 sends a serial command to the PC agent, and the PC agent opens the app.

## App Allowlist

Edit `config/apps.json` to change app buttons and launch commands.

```json
{
  "id": "spotify",
  "name": "Spotify",
  "group": "Media",
  "accent": "#27e2a4",
  "command": "spotify"
}
```

Only add commands you trust.

## Files

- `esp32_hub.ino`: ESP32-hosted phone UI.
- `pc-agent.ps1`: Windows serial listener that launches apps.
- `start-pc-agent.bat`: Friendly launcher for the PC agent.
- `config/apps.json`: App allowlist.
- `list-serial-ports.ps1`: Lists available COM ports.
- `esp32_serial_example.ino`: Minimal ESP32 hardware-button serial example.

## Requirements

- ESP32 board
- Windows PC
- Arduino IDE with ESP32 board support
- USB cable with data support
- Phone on the same Wi-Fi
- PowerShell

## Serial Commands

The ESP32 sends one line at a time over USB serial:

```text
launch:notepad
launch:steam
action:lock
```

The PC agent maps `launch:<id>` to `config/apps.json`.

## Troubleshooting

If the PC agent says access to the COM port is denied, close Arduino Serial Monitor, Serial Plotter, PlatformIO monitor, PuTTY, or any other serial tool. A COM port can only be opened by one program at a time.

If you are not sure which COM port to use:

```powershell
.\list-serial-ports.ps1
```

If the phone cannot open the ESP32 page, make sure the ESP32 connected to your Wi-Fi and your phone is on the same network. The PC agent prints the ESP32 address when the ESP32 starts.

## Fallback AP Mode

By default, `esp32_hub.ino` uses your normal Wi-Fi:

```cpp
const bool USE_HOME_WIFI = true;
```

If you want the ESP32 to create its own Wi-Fi instead, set:

```cpp
const bool USE_HOME_WIFI = false;
```

Then connect your phone to:

```text
Wi-Fi: ESP-Deck
Password: 12345678
URL: http://192.168.4.1
```

## Optional PC Web Mode

This repo also includes an older Node.js web-server prototype:

```powershell
npm start
```

Then open:

```text
http://localhost:3000
```

The ESP32 hub mode is the recommended mode.
