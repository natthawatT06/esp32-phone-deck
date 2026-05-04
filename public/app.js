const state = {
  apps: [],
  controllerUrls: [],
  isController: location.pathname.includes("controller") || matchMedia("(max-width: 760px)").matches
};

const actions = [
  { id: "start", label: "Start", glyph: "⊞" },
  { id: "desktop", label: "Home", glyph: "⌂" },
  { id: "refresh", label: "Reload", glyph: "↻" },
  { id: "close", label: "Close", glyph: "×" },
  { id: "lock", label: "Lock", glyph: "⌁" }
];

const statusEl = document.querySelector("#status");
const appsEl = document.querySelector("#apps");
const urlsEl = document.querySelector("#urls");
const eventsEl = document.querySelector("#events");
const quickActionsEl = document.querySelector("#quickActions");
const pageTitleEl = document.querySelector("#pageTitle");

function setStatus(text, mood = "ready") {
  statusEl.textContent = text;
  statusEl.dataset.mood = mood;
}

async function post(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await response.json();
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "Command failed");
  }
  return data;
}

function renderUrls() {
  urlsEl.innerHTML = "";
  if (!state.controllerUrls.length) {
    urlsEl.innerHTML = "<p>เปิดจากเครื่องนี้: http://localhost:3000/controller</p>";
    return;
  }
  state.controllerUrls.forEach(url => {
    const item = document.createElement("button");
    item.className = "url-pill";
    item.textContent = url;
    item.addEventListener("click", async () => {
      await navigator.clipboard?.writeText(url);
      setStatus("คัดลอกลิงก์แล้ว", "ok");
    });
    urlsEl.appendChild(item);
  });
}

function renderActions() {
  quickActionsEl.innerHTML = "";
  actions.forEach(action => {
    const button = document.createElement("button");
    button.className = "action-button";
    button.title = action.label;
    button.innerHTML = `<span>${action.glyph}</span><small>${action.label}</small>`;
    button.addEventListener("click", async () => {
      setStatus(`ส่งคำสั่ง ${action.label}`, "busy");
      try {
        await post("/api/action", { action: action.id });
        setStatus(`เสร็จ: ${action.label}`, "ok");
      } catch (error) {
        setStatus(error.message, "error");
      }
    });
    quickActionsEl.appendChild(button);
  });
}

function renderEvents(events) {
  if (!eventsEl) return;
  eventsEl.innerHTML = "";
  if (!events.length) {
    eventsEl.innerHTML = "<p>No phone commands yet.</p>";
    return;
  }

  events.slice(0, 8).forEach(event => {
    const item = document.createElement("div");
    item.className = "event-row";
    const time = new Date(event.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    item.innerHTML = `
      <strong>${event.message}</strong>
      <small>${time} · ${event.ip}</small>
    `;
    eventsEl.appendChild(item);
  });
}

async function refreshEvents() {
  if (!eventsEl || state.isController) return;
  try {
    const response = await fetch("/api/events", { cache: "no-store" });
    const data = await response.json();
    renderEvents(data.events || []);
  } catch {
    renderEvents([]);
  }
}

function renderApps() {
  appsEl.innerHTML = "";
  state.apps.forEach(app => {
    const button = document.createElement("button");
    button.className = "app-tile";
    button.style.setProperty("--accent", app.accent || "#27e2a4");
    button.innerHTML = `
      <span class="tile-mark">${app.name.slice(0, 2).toUpperCase()}</span>
      <span class="tile-copy">
        <strong>${app.name}</strong>
        <small>${app.group}</small>
      </span>
    `;
    button.addEventListener("click", async () => {
      setStatus(`กำลังเปิด ${app.name}`, "busy");
      try {
        await post("/api/launch", { id: app.id });
        setStatus(`เปิด ${app.name} แล้ว`, "ok");
      } catch (error) {
        setStatus(error.message, "error");
      }
    });
    appsEl.appendChild(button);
  });
}

async function boot() {
  if (state.isController) {
    document.body.classList.add("controller");
    pageTitleEl.textContent = "Phone Deck";
    await post("/api/hello", { device: "Phone" }).catch(() => {});
  }

  const response = await fetch("/api/apps", { cache: "no-store" });
  const data = await response.json();
  state.apps = data.apps || [];
  state.controllerUrls = data.controllerUrls || [];
  renderUrls();
  renderActions();
  renderApps();
  await refreshEvents();
  setInterval(refreshEvents, 1500);
}

boot().catch(error => {
  setStatus(error.message, "error");
});
