#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>

// Set to true if you want ESP32 to join your normal Wi-Fi.
// Set to false if you want ESP32 to create its own Wi-Fi named ESP-Deck.
const bool USE_HOME_WIFI = true;

// Home Wi-Fi mode. Change these two values, then upload again.
const char* WIFI_NAME = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Fallback AP mode. Used when USE_HOME_WIFI is false, or home Wi-Fi fails.
const char* AP_NAME = "ESP-Deck";
const char* AP_PASSWORD = "12345678";

WebServer server(80);

struct AppButton {
  const char* id;
  const char* name;
  const char* group;
  const char* accent;
};

AppButton apps[] = {
  {"steam", "Steam", "Games", "#27e2a4"},
  {"edge", "Microsoft Edge", "Web", "#31c7f7"},
  {"notepad", "Notepad", "Tools", "#f6d365"},
  {"calculator", "Calculator", "Tools", "#ff5da2"},
  {"explorer", "File Explorer", "System", "#9af04d"}
};

struct ActionButton {
  const char* id;
  const char* name;
};

ActionButton actions[] = {
  {"start", "Start"},
  {"desktop", "Home"},
  {"refresh", "Reload"},
  {"close", "Close"},
  {"lock", "Lock"}
};

String page() {
  String html = R"rawliteral(
<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ESP Deck</title>
  <style>
    *{box-sizing:border-box}body{margin:0;background:#090a07;color:#f3f1e8;font-family:Segoe UI,Arial,sans-serif}
    main{width:min(100% - 18px,540px);margin:0 auto;padding:14px 0}
    header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
    h1{margin:0;font-size:34px;line-height:1}#status{border:1px solid #34382a;padding:9px 12px;color:#27e2a4}
    .actions{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin-bottom:10px}
    .actions button{min-height:68px}
    .apps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    button{border:1px solid #34382a;border-radius:8px;background:#202217;color:#f3f1e8;font:inherit;font-weight:800}
    .app{position:relative;min-height:132px;text-align:left;padding:14px;overflow:hidden}
    .app small{display:block;color:#a8aaa0;margin-top:6px}
    .app:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--accent)}
  </style>
</head>
<body>
<main>
  <header><h1>ESP Deck</h1><div id="status">Ready</div></header>
  <section class="actions">
)rawliteral";

  for (size_t i = 0; i < sizeof(actions) / sizeof(actions[0]); i++) {
    html += "<button onclick=\"sendAction('";
    html += actions[i].id;
    html += "')\">";
    html += actions[i].name;
    html += "</button>";
  }

  html += R"rawliteral(
  </section>
  <section class="apps">
)rawliteral";

  for (size_t i = 0; i < sizeof(apps) / sizeof(apps[0]); i++) {
    html += "<button class=\"app\" style=\"--accent:";
    html += apps[i].accent;
    html += "\" onclick=\"launchApp('";
    html += apps[i].id;
    html += "')\"><span>";
    html += apps[i].name;
    html += "</span><small>";
    html += apps[i].group;
    html += "</small></button>";
  }

  html += R"rawliteral(
  </section>
</main>
<script>
const statusEl = document.querySelector('#status');
async function hit(url, text){
  statusEl.textContent = 'Sending';
  try {
    const res = await fetch(url);
    statusEl.textContent = res.ok ? text : 'Error';
  } catch(e) {
    statusEl.textContent = 'No link';
  }
}
function launchApp(id){ hit('/launch?id=' + encodeURIComponent(id), 'Launch ' + id); }
function sendAction(id){ hit('/action?id=' + encodeURIComponent(id), 'Action ' + id); }
</script>
</body>
</html>
)rawliteral";

  return html;
}

void handleRoot() {
  server.send(200, "text/html", page());
}

void handleLaunch() {
  if (!server.hasArg("id")) {
    server.send(400, "text/plain", "missing id");
    return;
  }

  Serial.print("launch:");
  Serial.println(server.arg("id"));
  server.send(200, "text/plain", "ok");
}

void handleAction() {
  if (!server.hasArg("id")) {
    server.send(400, "text/plain", "missing id");
    return;
  }

  Serial.print("action:");
  Serial.println(server.arg("id"));
  server.send(200, "text/plain", "ok");
}

void setup() {
  Serial.begin(115200);
  delay(300);

  if (USE_HOME_WIFI) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_NAME, WIFI_PASSWORD);

    Serial.println("info:Connecting to home WiFi");
    unsigned long started = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - started < 15000) {
      delay(300);
      Serial.print(".");
    }
    Serial.println();

    if (WiFi.status() == WL_CONNECTED) {
      Serial.print("info:WiFi connected ");
      Serial.println(WiFi.localIP());
      if (MDNS.begin("esp-deck")) {
        Serial.println("info:mDNS ready http://esp-deck.local");
      }
    } else {
      Serial.println("info:Home WiFi failed, starting fallback AP");
      WiFi.mode(WIFI_AP);
      WiFi.softAP(AP_NAME, AP_PASSWORD);
    }
  } else {
    WiFi.mode(WIFI_AP);
    WiFi.softAP(AP_NAME, AP_PASSWORD);
  }

  server.on("/", handleRoot);
  server.on("/launch", handleLaunch);
  server.on("/action", handleAction);
  server.begin();

  Serial.println("ESP Deck ready");
  if (WiFi.getMode() == WIFI_AP) {
    Serial.print("info:WiFi ");
    Serial.println(AP_NAME);
    Serial.print("info:Open http://");
    Serial.println(WiFi.softAPIP());
  } else {
    Serial.print("info:Open http://");
    Serial.println(WiFi.localIP());
    Serial.println("info:Or try http://esp-deck.local");
  }
}

void loop() {
  server.handleClient();
}
