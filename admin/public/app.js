const NAV = [
  ["overview", "Overview", "/dashboard"],
  ["provinces", "Provinces", "/provinces"],
  ["services", "Vehicle Services", "/services"],
  ["portals", "Government Portals", "/portals"],
  ["guides", "Guides", "/guides"],
  ["seo", "SEO Management", "/seo"],
  ["announcements", "Announcements", "/announcements"],
  ["links", "Link Monitoring", "/links"],
  ["media", "Media Library", "/media"],
  ["users", "User Management", "/users"],
  ["activity", "Activity Logs", "/activity"],
  ["settings", "Settings", "/settings"],
];

const MODULE_COPY = {
  provinces: ["Provinces", "Province records stay in the admin database until a later publishing approval."],
  services: ["Vehicle Services", "Service records and guide paths. Editing opens after content-management approval."],
  portals: ["Government Portals", "Official portal URLs. Existing public links are unchanged."],
  guides: ["Guides", "Guide records. Public HTML files are not rewritten from this screen."],
  seo: ["SEO Management", "Titles, descriptions, and canonicals for a later publish step."],
  announcements: ["Announcements", "Site notices. Nothing is shown on the public website yet."],
  links: ["Link Monitoring", "Stored check results. A timeout from this service is inconclusive."],
  media: ["Media Library", "Uploads stay in admin storage. They are not copied to the public website."],
};

let csrfToken = "";
let currentUser = null;

const view = document.getElementById("view");
const banner = document.getElementById("banner");

function showBanner(message) {
  banner.hidden = !message;
  banner.textContent = message || "";
}

async function api(path, options = {}) {
  const headers = Object.assign({ Accept: "application/json" }, options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (csrfToken && options.method && options.method !== "GET") headers["X-CSRF-Token"] = csrfToken;
  const response = await fetch(path, Object.assign({ credentials: "same-origin" }, options, { headers }));
  if (response.status === 401) {
    throw new Error("Authentication required.");
  }
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json")) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed.");
    return data;
  }
  if (!response.ok) throw new Error("Request failed.");
  return response;
}

function confirmAction(title, text) {
  const dialog = document.getElementById("confirm-dialog");
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-text").textContent = text;
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
  });
}

function routeName() {
  const path = location.pathname.replace(/\/$/, "") || "/dashboard";
  const match = NAV.find((item) => item[2] === path);
  return match ? match[0] : "overview";
}

function renderNav(active) {
  const nav = document.getElementById("nav");
  nav.innerHTML = "";
  for (const [key, label, href] of NAV) {
    if (key === "users" && !currentUser.permissions.includes("users.manage")) continue;
    if (key === "activity" && !currentUser.permissions.includes("activity.read")) continue;
    const link = document.createElement("a");
    link.href = href;
    link.textContent = label;
    if (key === active) link.setAttribute("aria-current", "page");
    link.addEventListener("click", (event) => {
      event.preventDefault();
      history.pushState({}, "", href);
      render();
    });
    nav.appendChild(link);
  }
}

function table(headers, rows) {
  if (!rows.length) return `<p class="empty">No records yet.</p>`;
  const head = headers.map((header) => `<th>${header}</th>`).join("");
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("");
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

function filterRows(rows, query) {
  if (!query) return rows;
  const needle = query.toLowerCase();
  return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(needle));
}

async function renderOverview() {
  const data = await api("/api/overview");
  const cards = [
    ["Guides", data.counts.guides],
    ["Portals", data.counts.portals],
    ["Media", data.counts.media],
    ["Revisions", data.counts.revisions],
  ].map(([label, value]) => `<article class="stat"><span>${label}</span><strong>${value}</strong></article>`).join("");
  view.innerHTML = `
    <div class="stats">${cards}</div>
    <article class="panel">
      <h2>Publishing</h2>
      <p class="muted">The public website is not connected. A publish request is recorded and then stopped.</p>
      <button type="button" id="publish-btn">Request publish</button>
    </article>`;
  document.getElementById("publish-btn").addEventListener("click", async () => {
    const ok = await confirmAction("Request publish", "Publishing is not connected. This will only record the attempt.");
    if (!ok) return;
    try {
      await api("/api/publish", { method: "POST", body: "{}" });
    } catch (error) {
      showBanner(error.message);
    }
  });
}

async function renderModule(name) {
  const [title, copy] = MODULE_COPY[name];
  const data = await api(`/api/modules/${name}`);
  const query = document.getElementById("module-search").value.trim();
  const items = filterRows(data.items || [], query);
  const rows = items.map((item) => [
    escapeHtml(item.title || item.name || item.label || item.filename || item.id),
    escapeHtml(item.status || item.result || item.mime_type || ""),
    escapeHtml(item.url || item.path || item.region_slug || item.canonical_url || ""),
  ]);
  let extra = "";
  if (name === "media" && currentUser.permissions.includes("media.write")) {
    extra = `
      <form id="media-form" class="toolbar">
        <input type="file" name="file" accept="image/png,image/jpeg,image/webp" required>
        <input type="text" name="altText" placeholder="Alt text">
        <button type="submit">Upload</button>
      </form>`;
  }
  view.innerHTML = `<article class="panel"><p class="muted">${copy}</p>${extra}${table(["Name", "Status", "Detail"], rows)}</article>`;
  const form = document.getElementById("media-form");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const body = new FormData(form);
      try {
        await api("/api/media", { method: "POST", body });
        showBanner("Image stored in the admin media library.");
        render();
      } catch (error) {
        showBanner(error.message);
      }
    });
  }
  document.getElementById("module-title").textContent = title;
}

async function renderUsers() {
  const data = await api("/api/users");
  const query = document.getElementById("module-search").value.trim();
  const items = filterRows(data.items || [], query);
  const rows = items.map((item) => [
    escapeHtml(item.email),
    escapeHtml(item.role),
    escapeHtml(item.status),
    `<button type="button" class="ghost" data-user="${escapeHtml(item.id)}" data-status="${item.status === "active" ? "disabled" : "active"}">${item.status === "active" ? "Disable" : "Enable"}</button>`,
  ]);
  view.innerHTML = `
    <article class="panel">
      <form id="user-form" class="toolbar">
        <input name="displayName" placeholder="Name" required>
        <input name="email" type="email" placeholder="Email" required>
        <input name="password" type="password" placeholder="Password, 12+ characters" minlength="12" required>
        <select name="role">
          <option value="editor">Editor</option>
          <option value="publisher">Publisher</option>
          <option value="auditor">Auditor</option>
          <option value="owner">Owner</option>
        </select>
        <button type="submit">Add user</button>
      </form>
      ${table(["Email", "Role", "Status", "Action"], rows)}
    </article>`;
  document.getElementById("user-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    try {
      await api("/api/users", {
        method: "POST",
        body: JSON.stringify({
          displayName: form.get("displayName"),
          email: form.get("email"),
          password: form.get("password"),
          role: form.get("role"),
        }),
      });
      render();
    } catch (error) {
      showBanner(error.message);
    }
  });
  view.querySelectorAll("[data-user]").forEach((button) => {
    button.addEventListener("click", async () => {
      const ok = await confirmAction("Change account status", "This updates the staff account and can revoke its sessions.");
      if (!ok) return;
      await api(`/api/users/${button.dataset.user}`, {
        method: "PATCH",
        body: JSON.stringify({ status: button.dataset.status }),
      });
      render();
    });
  });
}

async function renderActivity() {
  const data = await api("/api/activity");
  const query = document.getElementById("module-search").value.trim();
  const items = filterRows(data.items || [], query);
  const rows = items.map((item) => [
    escapeHtml(new Date(item.created_at).toISOString()),
    escapeHtml(item.actor_email || "system"),
    escapeHtml(item.action),
    escapeHtml(item.entity_type || ""),
  ]);
  view.innerHTML = `<article class="panel">${table(["Time", "Actor", "Action", "Target"], rows)}</article>`;
}

async function renderSettings() {
  const [settings, revisions] = await Promise.all([api("/api/settings"), api("/api/revisions")]);
  const revisionRows = (revisions.items || []).map((item) => [
    escapeHtml(item.entity_type),
    escapeHtml(item.entity_id),
    escapeHtml(item.revision_number),
    revisions.canRollback
      ? `<button type="button" class="ghost" data-revision="${escapeHtml(item.id)}">Roll back</button>`
      : "Read only",
  ]);
  view.innerHTML = `
    <article class="panel">
      <h2>Administration host</h2>
      <p class="muted">Proposed hostname: admin.vehiclehubpk.com. Publishing remains disconnected.</p>
      <p>${currentUser.loginRequired === false ? "Sign-in is off for now. This dashboard is open." : `Signed in as ${escapeHtml(currentUser.email)} (${escapeHtml(currentUser.roles.join(", "))}).`}</p>
      ${currentUser.permissions.includes("backup.manage") ? '<button type="button" id="backup-btn">Download backup</button>' : ""}
    </article>
    <article class="panel">
      <h2>Content revisions</h2>
      <p class="muted">Rollback restores a stored snapshot in the admin database. It does not change the public website.</p>
      ${table(["Type", "Record", "Revision", "Action"], revisionRows)}
    </article>`;
  const backup = document.getElementById("backup-btn");
  if (backup) {
    backup.addEventListener("click", async () => {
      const ok = await confirmAction("Download backup", "The export omits password hashes, authenticator secrets, and sessions.");
      if (!ok) return;
      const response = await fetch("/api/backup", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        body: "{}",
      });
      if (!response.ok) throw new Error("Backup failed.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "vehicle-hub-pk-admin-backup.json";
      link.click();
      URL.revokeObjectURL(url);
    });
  }
  view.querySelectorAll("[data-revision]").forEach((button) => {
    button.addEventListener("click", async () => {
      const ok = await confirmAction("Roll back revision", "This restores the admin record only.");
      if (!ok) return;
      try {
        await api(`/api/revisions/${button.dataset.revision}/rollback`, { method: "POST", body: "{}" });
        showBanner("Revision restored in the admin database.");
      } catch (error) {
        showBanner(error.message);
      }
    });
  });
  void settings;
}

async function render() {
  const active = routeName();
  renderNav(active);
  const navItem = NAV.find((item) => item[0] === active);
  document.getElementById("module-kicker").textContent = navItem[1];
  document.getElementById("module-title").textContent = navItem[1];
  showBanner(currentUser?.loginRequired === false ? "Sign-in is off for now." : "");
  try {
    if (active === "overview") await renderOverview();
    else if (active === "users") await renderUsers();
    else if (active === "activity") await renderActivity();
    else if (active === "settings") await renderSettings();
    else await renderModule(active);
  } catch (error) {
    view.innerHTML = `<article class="panel"><p class="error">${escapeHtml(error.message)}</p></article>`;
  }
}

document.getElementById("theme-btn").addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("vh-admin-theme", next);
});

document.getElementById("menu-btn").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  const open = sidebar.classList.toggle("open");
  document.getElementById("menu-btn").setAttribute("aria-expanded", open ? "true" : "false");
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  await api("/api/logout", { method: "POST", body: "{}" });
  location.href = "/";
});
document.getElementById("logout-btn").hidden = true;

document.getElementById("module-search").addEventListener("input", () => render());
window.addEventListener("popstate", () => render());

api("/api/me").then((data) => {
  currentUser = data.user;
  csrfToken = data.csrfToken;
  document.getElementById("logout-btn").hidden = currentUser.loginRequired === false;
  if (currentUser.ownerNeedsTotp) location.href = "/";
  else return render();
}).catch((error) => {
  view.innerHTML = `<article class="panel"><p class="error">${escapeHtml(error.message)}</p></article>`;
});
