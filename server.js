const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const APPS_FILE = path.join(ROOT, "config", "apps.json");
const events = [];

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8"
};

function readApps() {
  const raw = fs.readFileSync(APPS_FILE, "utf8");
  return JSON.parse(raw);
}

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}

function clientIp(req) {
  return (req.socket.remoteAddress || "unknown").replace(/^::ffff:/, "");
}

function addEvent(type, message, req) {
  events.unshift({
    type,
    message,
    ip: req ? clientIp(req) : "local",
    at: new Date().toISOString()
  });
  events.splice(30);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function launchCommand(command) {
  const child = spawn("cmd.exe", ["/d", "/s", "/c", "start", "\"\"", command], {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  child.unref();
}

function runAction(action) {
  const scripts = {
    start: "$wshell = New-Object -ComObject wscript.shell; $wshell.SendKeys('^{ESC}')",
    desktop: "$shell = New-Object -ComObject Shell.Application; $shell.ToggleDesktop()",
    refresh: "$wshell = New-Object -ComObject wscript.shell; $wshell.SendKeys('{F5}')",
    close: "$wshell = New-Object -ComObject wscript.shell; $wshell.SendKeys('%{F4}')",
    lock: "rundll32.exe user32.dll,LockWorkStation"
  };

  if (!scripts[action]) {
    throw new Error("Unknown action");
  }

  const child = spawn("powershell.exe", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-Command",
    scripts[action]
  ], {
    detached: true,
    stdio: "ignore",
    windowsHide: true
  });
  child.unref();
}

function lanAddresses() {
  const interfaces = os.networkInterfaces();
  return Object.values(interfaces)
    .flat()
    .filter(item => item && item.family === "IPv4" && !item.internal)
    .map(item => `http://${item.address}:${PORT}/controller`);
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let filePath = url.pathname === "/" || url.pathname === "/controller" ? "/index.html" : url.pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(PUBLIC, filePath);

  if (!fullPath.startsWith(PUBLIC)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(fullPath)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url.startsWith("/api/apps")) {
      json(res, 200, { apps: readApps(), controllerUrls: lanAddresses() });
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/events")) {
      json(res, 200, { events });
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/hello")) {
      const body = await readBody(req);
      addEvent("hello", `${body.device || "Controller"} connected`, req);
      json(res, 200, { ok: true, at: new Date().toISOString() });
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/launch")) {
      const body = await readBody(req);
      const app = readApps().find(item => item.id === body.id);
      if (!app) {
        json(res, 404, { ok: false, error: "App not found" });
        return;
      }
      launchCommand(app.command);
      addEvent("launch", `Launch ${app.name}`, req);
      json(res, 200, { ok: true, launched: app.name, at: new Date().toISOString() });
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/action")) {
      const body = await readBody(req);
      runAction(body.action);
      addEvent("action", `Action ${body.action}`, req);
      json(res, 200, { ok: true, action: body.action, at: new Date().toISOString() });
      return;
    }

    serveStatic(req, res);
  } catch (error) {
    json(res, 500, { ok: false, error: error.message });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  const urls = lanAddresses();
  console.log(`Phone Deck is running at http://localhost:${PORT}`);
  if (urls.length) {
    console.log("Open this on your phone:");
    urls.forEach(url => console.log(`  ${url}`));
  }
});
