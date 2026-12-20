import {
  decryptSecret,
  dummyPasswordCheck,
  encryptSecret,
  hashPassword,
  id,
  newRecoveryCodes,
  newTotpSecret,
  now,
  randomToken,
  sha256Hex,
  verifyPassword,
  verifyTotp,
} from "./crypto.js";
import {
  clearCookie,
  clientIp,
  cookie,
  isSecureRequest,
  json,
  normalizeEmail,
  parseCookies,
  readJson,
  validEmail,
  validPassword,
  withSecurityHeaders,
} from "./http.js";

const SESSION_COOKIE = "vh_admin_session";
const PENDING_COOKIE = "vh_admin_pending";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const IDLE_TTL_MS = 30 * 60 * 1000;
const PENDING_TTL_MS = 5 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_LIMIT = 5;

function loginRequired(env) {
  return String(env.LOGIN_REQUIRED || "").toLowerCase() === "true";
}

const MODULES = {
  provinces: { table: "provinces", permission: "provinces.read", order: "sort_order, name" },
  services: { table: "services", permission: "services.read", order: "title" },
  portals: { table: "government_links", permission: "portals.read", order: "label" },
  guides: { table: "guides", permission: "guides.read", order: "title" },
  seo: { table: "seo_metadata", permission: "seo.read", order: "entity_type, entity_id" },
  announcements: { table: "announcements", permission: "announcements.read", order: "updated_at DESC" },
  links: { table: "link_checks", permission: "links.read", order: "checked_at DESC" },
  media: { table: "media", permission: "media.read", order: "created_at DESC" },
};

function requireEnv(env) {
  const missing = ["PASSWORD_PEPPER", "SESSION_SECRET", "TOTP_ENCRYPTION_KEY", "BOOTSTRAP_TOKEN"].filter(
    (key) => !env[key],
  );
  if (missing.length) {
    const error = new Error("Admin Worker secrets are not configured.");
    error.status = 503;
    throw error;
  }
}

async function audit(env, actorId, action, entityType, entityId, metadata = {}) {
  await env.DB.prepare(
    `INSERT INTO activity_logs (id, actor_user_id, action, entity_type, entity_id, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(id("log"), actorId, action, entityType, entityId, JSON.stringify(metadata), now())
    .run();
}

async function permissionsFor(env, userId) {
  const result = await env.DB.prepare(
    `SELECT DISTINCT p.key AS key, r.name AS role
     FROM user_roles ur
     JOIN roles r ON r.id = ur.role_id
     JOIN role_permissions rp ON rp.role_id = r.id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE ur.user_id = ?`,
  )
    .bind(userId)
    .all();
  const roles = [...new Set((result.results || []).map((row) => row.role))];
  const permissions = [...new Set((result.results || []).map((row) => row.key))];
  return { roles, permissions };
}

function hasPermission(auth, key) {
  return auth.permissions.includes(key);
}

async function openAccess(env) {
  const result = await env.DB.prepare(
    `SELECT DISTINCT p.key AS key
     FROM role_permissions rp
     JOIN roles r ON r.id = rp.role_id
     JOIN permissions p ON p.id = rp.permission_id
     WHERE r.name = 'owner'`,
  ).all();
  return {
    sessionId: null,
    userId: null,
    email: "open-access",
    displayName: "Open access",
    totpEnabled: true,
    csrfHash: null,
    roles: ["owner"],
    permissions: [...new Set((result.results || []).map((row) => row.key))],
    pending: false,
    openAccess: true,
  };
}

async function loadSession(env, token, { pending = false } = {}) {
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT s.*, u.email, u.display_name, u.status, u.totp_enabled, u.password_hash
     FROM sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first();
  if (!row || row.revoked_at || row.status !== "active") return null;
  const current = now();
  if (row.expires_at <= current || current - row.last_seen_at > IDLE_TTL_MS) return null;
  if (pending ? row.pending_2fa !== 1 : row.pending_2fa !== 0) return null;
  await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE id = ?").bind(current, row.id).run();
  const access = await permissionsFor(env, row.user_id);
  return {
    sessionId: row.id,
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    totpEnabled: row.totp_enabled === 1,
    csrfHash: row.csrf_hash,
    roles: access.roles,
    permissions: access.permissions,
    pending: row.pending_2fa === 1,
  };
}

async function createSession(env, request, userId, { pending = false } = {}) {
  const token = randomToken();
  const csrf = randomToken();
  const created = now();
  const ttl = pending ? PENDING_TTL_MS : SESSION_TTL_MS;
  await env.DB.prepare(
    `INSERT INTO sessions
      (id, user_id, token_hash, csrf_hash, pending_2fa, created_at, expires_at, last_seen_at, ip_hash, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id("ses"),
      userId,
      await sha256Hex(token),
      await sha256Hex(csrf),
      pending ? 1 : 0,
      created,
      created + ttl,
      created,
      await sha256Hex(`${env.SESSION_SECRET}:${clientIp(request)}`),
      (request.headers.get("User-Agent") || "").slice(0, 180),
    )
    .run();
  return { token, csrf, maxAge: Math.floor(ttl / 1000) };
}

function sessionCookies(request, session, pending = false) {
  const secure = isSecureRequest(request);
  const name = pending ? PENDING_COOKIE : SESSION_COOKIE;
  return {
    "Set-Cookie": cookie(name, session.token, { maxAge: session.maxAge, secure }),
  };
}

async function requireCsrf(request, auth) {
  if (auth.openAccess) return;
  const header = request.headers.get("X-CSRF-Token") || "";
  if (!header || (await sha256Hex(header)) !== auth.csrfHash) {
    const error = new Error("CSRF token is missing or invalid.");
    error.status = 403;
    throw error;
  }
}

async function requireAuth(env, request, { pending = false } = {}) {
  if (!loginRequired(env) && !pending) return openAccess(env);
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = pending ? cookies[PENDING_COOKIE] : cookies[SESSION_COOKIE];
  const auth = await loadSession(env, token, { pending });
  if (!auth) {
    const error = new Error("Authentication required.");
    error.status = 401;
    throw error;
  }
  return auth;
}

async function tooManyAttempts(env, email, ipHash) {
  const since = now() - LOGIN_WINDOW_MS;
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS count FROM login_attempts
     WHERE success = 0 AND attempted_at >= ? AND (email_normalized = ? OR ip_hash = ?)`,
  )
    .bind(since, email, ipHash)
    .first();
  return (row?.count || 0) >= LOGIN_LIMIT;
}

async function recordAttempt(env, email, ipHash, success) {
  await env.DB.prepare(
    `INSERT INTO login_attempts (id, email_normalized, ip_hash, attempted_at, success)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(id("att"), email, ipHash, now(), success ? 1 : 0)
    .run();
}

function publicUser(auth) {
  return {
    id: auth.userId,
    email: auth.email,
    displayName: auth.displayName,
    roles: auth.roles,
    permissions: auth.permissions,
    totpEnabled: auth.totpEnabled,
    ownerNeedsTotp: !auth.openAccess && auth.roles.includes("owner") && !auth.totpEnabled,
    loginRequired: !auth.openAccess,
  };
}

async function handleHealth(env) {
  const required = loginRequired(env);
  let database = "unavailable";
  try {
    await env.DB.prepare("SELECT 1 AS ok").first();
    database = "ok";
  } catch {
    database = "unavailable";
  }
  let media = "unbound";
  if (env.MEDIA) {
    try {
      await env.MEDIA.head("__healthcheck__");
      media = "ok";
    } catch {
      media = "ok";
    }
  }
  const ok = database === "ok";
  return json(
    {
      ok,
      service: "vehicle-hub-pk-admin",
      database,
      media,
      publishingConnected: false,
    loginRequired: required,
    },
    ok ? 200 : 503,
  );
}

async function handleSetup(env, request) {
  const body = await readJson(request);
  const token = request.headers.get("X-Bootstrap-Token") || "";
  if (!token || token !== env.BOOTSTRAP_TOKEN) {
    return json({ error: "Setup is not authorized." }, 403);
  }
  const existing = await env.DB.prepare(
    `SELECT COUNT(*) AS count
     FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.name = 'owner'`,
  ).first();
  if ((existing?.count || 0) > 0) return json({ error: "An owner account already exists." }, 409);

  const email = normalizeEmail(body.email);
  const displayName = String(body.displayName || "Owner").trim().slice(0, 80);
  if (!validEmail(email) || !validPassword(body.password)) {
    return json({ error: "Enter a valid email and a password of at least 12 characters." }, 400);
  }

  const userId = id("usr");
  const created = now();
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO admin_users
        (id, email, display_name, password_hash, status, totp_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'active', 0, ?, ?)`,
    ).bind(userId, email, displayName || "Owner", await hashPassword(body.password, env.PASSWORD_PEPPER), created, created),
    env.DB.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, 'role_owner')").bind(userId),
  ]);
  await audit(env, userId, "owner.bootstrap", "admin_user", userId, { email });
  return json({ ok: true, email }, 201);
}

async function handleLogin(env, request) {
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const ipHash = await sha256Hex(`${env.SESSION_SECRET}:${clientIp(request)}`);
  if (await tooManyAttempts(env, email, ipHash)) {
    await audit(env, null, "login.rate_limited", "admin_user", null, { email });
    return json({ error: "Too many sign-in attempts. Try again later." }, 429);
  }

  const user = validEmail(email)
    ? await env.DB.prepare("SELECT * FROM admin_users WHERE email = ?").bind(email).first()
    : null;
  const passwordOk = user
    ? await verifyPassword(String(body.password || ""), env.PASSWORD_PEPPER, user.password_hash)
    : (await dummyPasswordCheck(env.PASSWORD_PEPPER), false);

  if (!user || !passwordOk || user.status !== "active") {
    await recordAttempt(env, email || "invalid", ipHash, false);
    await audit(env, user?.id || null, "login.failed", "admin_user", user?.id || null, { email });
    return json({ error: "Email or password is incorrect." }, 401);
  }

  await recordAttempt(env, email, ipHash, true);
  const access = await permissionsFor(env, user.id);
  const owner = access.roles.includes("owner");
  if (owner) {
    const pending = await createSession(env, request, user.id, { pending: true });
    await audit(env, user.id, "login.password_ok", "admin_user", user.id, { step: "totp" });
    return json(
      {
        requiresTotp: true,
        totpEnrolled: user.totp_enabled === 1,
        csrfToken: pending.csrf,
      },
      200,
      sessionCookies(request, pending, true),
    );
  }

  const session = await createSession(env, request, user.id);
  await env.DB.prepare("UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?")
    .bind(now(), now(), user.id)
    .run();
  await audit(env, user.id, "login.success", "admin_user", user.id, {});
  return json(
    { ok: true, csrfToken: session.csrf, user: { email: user.email } },
    200,
    sessionCookies(request, session),
  );
}

async function finishOwnerSession(env, request, auth, method) {
  const secure = isSecureRequest(request);
  await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").bind(now(), auth.sessionId).run();
  const session = await createSession(env, request, auth.userId);
  await env.DB.prepare("UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?")
    .bind(now(), now(), auth.userId)
    .run();
  await audit(env, auth.userId, "login.success", "admin_user", auth.userId, { method });
  const headers = new Headers();
  headers.append("Set-Cookie", cookie(SESSION_COOKIE, session.token, { maxAge: session.maxAge, secure }));
  headers.append("Set-Cookie", clearCookie(PENDING_COOKIE, secure));
  return json({ ok: true, csrfToken: session.csrf }, 200, headers);
}

async function handleTotpLogin(env, request) {
  const auth = await requireAuth(env, request, { pending: true });
  await requireCsrf(request, auth);
  const body = await readJson(request);
  const user = await env.DB.prepare("SELECT * FROM admin_users WHERE id = ?").bind(auth.userId).first();
  if (!user?.totp_secret_enc || user.totp_enabled !== 1) {
    return json({ error: "Set up an authenticator before finishing sign-in.", enroll: true }, 409);
  }
  const secret = await decryptSecret(user.totp_secret_enc, env.TOTP_ENCRYPTION_KEY);
  const code = String(body.code || "");
  let accepted = await verifyTotp(secret, code);
  let method = "totp";
  if (!accepted && body.recoveryCode) {
    const codeHash = await sha256Hex(String(body.recoveryCode).trim().toUpperCase());
    const recovery = await env.DB.prepare(
      "SELECT id FROM recovery_codes WHERE user_id = ? AND code_hash = ? AND used_at IS NULL",
    )
      .bind(user.id, codeHash)
      .first();
    if (recovery) {
      await env.DB.prepare("UPDATE recovery_codes SET used_at = ? WHERE id = ?").bind(now(), recovery.id).run();
      accepted = true;
      method = "recovery";
    }
  }
  if (!accepted) {
    await audit(env, user.id, "login.totp_failed", "admin_user", user.id, {});
    return json({ error: "The authentication code is incorrect." }, 401);
  }
  return finishOwnerSession(env, request, auth, method);
}

async function handleTotpSetup(env, request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const pending = await loadSession(env, cookies[PENDING_COOKIE], { pending: true });
  const active = pending ? null : await loadSession(env, cookies[SESSION_COOKIE]);
  const auth = pending || active;
  if (!auth) return json({ error: "Authentication required." }, 401);
  if (!auth.roles.includes("owner")) return json({ error: "Two-factor setup is required for Owner accounts." }, 403);
  await requireCsrf(request, auth);
  const existing = await env.DB.prepare("SELECT totp_enabled FROM admin_users WHERE id = ?").bind(auth.userId).first();
  if (existing?.totp_enabled === 1) {
    return json({ error: "Two-factor authentication is already enabled." }, 409);
  }

  const secret = newTotpSecret();
  const encrypted = await encryptSecret(secret, env.TOTP_ENCRYPTION_KEY);
  await env.DB.prepare("UPDATE admin_users SET totp_secret_enc = ?, totp_enabled = 0, updated_at = ? WHERE id = ?")
    .bind(encrypted, now(), auth.userId)
    .run();
  await audit(env, auth.userId, "totp.setup_started", "admin_user", auth.userId, {});
  return json({
    secret,
    otpauth: `otpauth://totp/Vehicle%20Hub%20PK:${encodeURIComponent(auth.email)}?secret=${secret}&issuer=Vehicle%20Hub%20PK&digits=6&period=30`,
  });
}

async function handleTotpConfirm(env, request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const pending = await loadSession(env, cookies[PENDING_COOKIE], { pending: true });
  const active = pending ? null : await loadSession(env, cookies[SESSION_COOKIE]);
  const auth = pending || active;
  if (!auth) return json({ error: "Authentication required." }, 401);
  await requireCsrf(request, auth);
  if (!auth.roles.includes("owner")) return json({ error: "Two-factor setup is required for Owner accounts." }, 403);
  const body = await readJson(request);
  const user = await env.DB.prepare("SELECT totp_secret_enc FROM admin_users WHERE id = ?").bind(auth.userId).first();
  if (!user?.totp_secret_enc) return json({ error: "Start two-factor setup first." }, 409);
  const secret = await decryptSecret(user.totp_secret_enc, env.TOTP_ENCRYPTION_KEY);
  if (!(await verifyTotp(secret, body.code))) return json({ error: "The authentication code is incorrect." }, 401);

  const codes = newRecoveryCodes();
  const statements = [
    env.DB.prepare("UPDATE admin_users SET totp_enabled = 1, updated_at = ? WHERE id = ?").bind(now(), auth.userId),
    env.DB.prepare("DELETE FROM recovery_codes WHERE user_id = ?").bind(auth.userId),
  ];
  for (const code of codes) {
    statements.push(
      env.DB.prepare("INSERT INTO recovery_codes (id, user_id, code_hash) VALUES (?, ?, ?)").bind(
        id("rcv"),
        auth.userId,
        await sha256Hex(code),
      ),
    );
  }
  await env.DB.batch(statements);
  await audit(env, auth.userId, "totp.enabled", "admin_user", auth.userId, {});
  if (pending) {
    const response = await finishOwnerSession(env, request, auth, "totp-enroll");
    const payload = await response.json();
    return json({ ...payload, recoveryCodes: codes }, 200, response.headers);
  }
  return json({ ok: true, recoveryCodes: codes });
}

async function handleLogout(env, request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const auth = await loadSession(env, cookies[SESSION_COOKIE]);
  if (auth) {
    await requireCsrf(request, auth);
    await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").bind(now(), auth.sessionId).run();
    await audit(env, auth.userId, "logout", "session", auth.sessionId, {});
  }
  const pending = await loadSession(env, cookies[PENDING_COOKIE], { pending: true });
  if (pending) {
    await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").bind(now(), pending.sessionId).run();
  }
  const secure = isSecureRequest(request);
  const headers = new Headers();
  headers.append("Set-Cookie", clearCookie(SESSION_COOKIE, secure));
  headers.append("Set-Cookie", clearCookie(PENDING_COOKIE, secure));
  return json({ ok: true }, 200, headers);
}

async function handleOverview(env, auth) {
  if (!hasPermission(auth, "dashboard.read")) return json({ error: "You do not have permission to do that." }, 403);
  const counts = {};
  for (const [key, module] of Object.entries(MODULES)) {
    const row = await env.DB.prepare(`SELECT COUNT(*) AS count FROM ${module.table}`).first();
    counts[key] = row?.count || 0;
  }
  const users = await env.DB.prepare("SELECT COUNT(*) AS count FROM admin_users").first();
  const logs = await env.DB.prepare("SELECT COUNT(*) AS count FROM activity_logs").first();
  const revisions = await env.DB.prepare("SELECT COUNT(*) AS count FROM content_revisions").first();
  return json({
    counts: {
      ...counts,
      users: users?.count || 0,
      activity: logs?.count || 0,
      revisions: revisions?.count || 0,
    },
    publishingConnected: false,
    roles: auth.roles,
  });
}

async function handleModule(env, auth, name) {
  const module = MODULES[name];
  if (!module) return json({ error: "Unknown module." }, 404);
  if (!hasPermission(auth, module.permission)) return json({ error: "You do not have permission to do that." }, 403);
  const result = await env.DB.prepare(`SELECT * FROM ${module.table} ORDER BY ${module.order} LIMIT 100`).all();
  return json({ items: result.results || [], writable: false, publishingConnected: false });
}

async function handleUsers(env, request, auth) {
  if (!hasPermission(auth, "users.manage")) return json({ error: "You do not have permission to do that." }, 403);
  if (request.method === "GET") {
    const result = await env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, u.status, u.totp_enabled, u.last_login_at, r.name AS role
       FROM admin_users u
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       ORDER BY u.email`,
    ).all();
    return json({ items: result.results || [] });
  }

  await requireCsrf(request, auth);
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const role = String(body.role || "");
  const displayName = String(body.displayName || "").trim().slice(0, 80);
  if (!validEmail(email) || !validPassword(body.password) || !["publisher", "editor", "auditor", "owner"].includes(role)) {
    return json({ error: "Enter a valid email, role, and password of at least 12 characters." }, 400);
  }
  const roleRow = await env.DB.prepare("SELECT id FROM roles WHERE name = ?").bind(role).first();
  const userId = id("usr");
  const created = now();
  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO admin_users
          (id, email, display_name, password_hash, status, totp_enabled, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'active', 0, ?, ?)`,
      ).bind(userId, email, displayName || email, await hashPassword(body.password, env.PASSWORD_PEPPER), created, created),
      env.DB.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)").bind(userId, roleRow.id),
    ]);
  } catch {
    return json({ error: "That email is already in use." }, 409);
  }
  await audit(env, auth.userId, "user.created", "admin_user", userId, { email, role });
  return json({ ok: true, id: userId }, 201);
}

async function handleUserPatch(env, request, auth, userId) {
  if (!hasPermission(auth, "users.manage")) return json({ error: "You do not have permission to do that." }, 403);
  await requireCsrf(request, auth);
  const body = await readJson(request);
  const user = await env.DB.prepare("SELECT id, email FROM admin_users WHERE id = ?").bind(userId).first();
  if (!user) return json({ error: "User not found." }, 404);
  if (body.status === "disabled" || body.status === "active") {
    if (userId === auth.userId && body.status === "disabled") {
      return json({ error: "You cannot disable your own account." }, 400);
    }
    await env.DB.prepare("UPDATE admin_users SET status = ?, updated_at = ? WHERE id = ?")
      .bind(body.status, now(), userId)
      .run();
    if (body.status === "disabled") {
      await env.DB.prepare("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL")
        .bind(now(), userId)
        .run();
    }
    await audit(env, auth.userId, "user.status", "admin_user", userId, { status: body.status });
  }
  return json({ ok: true });
}

async function handleActivity(env, auth) {
  if (!hasPermission(auth, "activity.read")) return json({ error: "You do not have permission to do that." }, 403);
  const result = await env.DB.prepare(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.metadata_json, a.created_at, u.email AS actor_email
     FROM activity_logs a
     LEFT JOIN admin_users u ON u.id = a.actor_user_id
     ORDER BY a.created_at DESC
     LIMIT 200`,
  ).all();
  return json({ items: result.results || [] });
}

async function handleSettings(env, request, auth) {
  if (request.method === "GET") {
    if (!hasPermission(auth, "dashboard.read")) return json({ error: "You do not have permission to do that." }, 403);
    const result = await env.DB.prepare("SELECT key, value_json, updated_at FROM settings ORDER BY key").all();
    return json({
      items: result.results || [],
      canManage: hasPermission(auth, "settings.manage"),
      publishingConnected: false,
    });
  }
  if (!hasPermission(auth, "settings.manage")) return json({ error: "You do not have permission to do that." }, 403);
  await requireCsrf(request, auth);
  const body = await readJson(request);
  const key = String(body.key || "");
  if (!/^[a-z0-9_.-]{1,64}$/.test(key) || key === "publishing") {
    return json({ error: "That setting cannot be changed here." }, 400);
  }
  await env.DB.prepare(
    `INSERT INTO settings (key, value_json, updated_at, updated_by)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
  )
    .bind(key, JSON.stringify(body.value ?? {}), now(), auth.userId)
    .run();
  await audit(env, auth.userId, "settings.updated", "settings", key, {});
  return json({ ok: true });
}

const BACKUP_TABLES = [
  "admin_users",
  "roles",
  "permissions",
  "role_permissions",
  "user_roles",
  "provinces",
  "services",
  "government_links",
  "service_links",
  "districts",
  "guides",
  "guide_sections",
  "announcements",
  "seo_metadata",
  "fee_schedules",
  "media",
  "content_revisions",
  "publish_jobs",
  "link_checks",
  "activity_logs",
  "settings",
  "backup_exports",
];

async function handleBackup(env, request, auth) {
  if (!hasPermission(auth, "backup.manage")) return json({ error: "You do not have permission to do that." }, 403);
  await requireCsrf(request, auth);
  const tables = {};
  for (const table of BACKUP_TABLES) {
    const result = await env.DB.prepare(`SELECT * FROM ${table}`).all();
    const rows = result.results || [];
    tables[table] =
      table === "admin_users"
        ? rows.map((row) => ({
            ...row,
            password_hash: "[redacted]",
            totp_secret_enc: row.totp_secret_enc ? "[redacted]" : null,
          }))
        : rows;
  }
  const payload = {
    exportedAt: new Date().toISOString(),
    database: "vehicle-hub-pk-admin",
    note: "Password hashes, TOTP secrets, sessions, and recovery codes are omitted from this download.",
    tables,
  };
  const encoded = JSON.stringify(payload);
  const backupId = id("bak");
  await env.DB.prepare(
    "INSERT INTO backup_exports (id, created_by, created_at, byte_size, table_count) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(backupId, auth.userId, now(), encoded.length, BACKUP_TABLES.length)
    .run();
  await audit(env, auth.userId, "backup.exported", "backup", backupId, { byteSize: encoded.length });
  return new Response(encoded, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="vehicle-hub-pk-admin-backup.json"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handleRevisions(env, auth) {
  if (!hasPermission(auth, "guides.read") && !hasPermission(auth, "revisions.rollback")) {
    return json({ error: "You do not have permission to do that." }, 403);
  }
  const result = await env.DB.prepare(
    `SELECT id, entity_type, entity_id, revision_number, created_at, note
     FROM content_revisions
     ORDER BY created_at DESC
     LIMIT 100`,
  ).all();
  return json({ items: result.results || [], canRollback: hasPermission(auth, "revisions.rollback") });
}

const ROLLBACK_TABLES = {
  guide: "guides",
  province: "provinces",
  service: "services",
  government_link: "government_links",
  announcement: "announcements",
  seo: "seo_metadata",
};

async function handleRollback(env, request, auth, revisionId) {
  if (!hasPermission(auth, "revisions.rollback")) return json({ error: "You do not have permission to do that." }, 403);
  await requireCsrf(request, auth);
  const revision = await env.DB.prepare("SELECT * FROM content_revisions WHERE id = ?").bind(revisionId).first();
  if (!revision) return json({ error: "Revision not found." }, 404);
  const table = ROLLBACK_TABLES[revision.entity_type];
  if (!table) return json({ error: "This revision type cannot be restored yet." }, 400);
  let snapshot;
  try {
    snapshot = JSON.parse(revision.snapshot_json);
  } catch {
    return json({ error: "Revision snapshot is unreadable." }, 500);
  }
  const allowed = Object.keys(snapshot).filter((key) => /^[a-z_]+$/.test(key) && key !== "id");
  if (!allowed.length) return json({ error: "Revision snapshot is empty." }, 400);
  const assignments = allowed.map((key) => `${key} = ?`).join(", ");
  await env.DB.prepare(`UPDATE ${table} SET ${assignments} WHERE id = ?`)
    .bind(...allowed.map((key) => snapshot[key]), revision.entity_id)
    .run();
  await audit(env, auth.userId, "revision.rollback", revision.entity_type, revision.entity_id, {
    revisionId,
    revisionNumber: revision.revision_number,
  });
  return json({ ok: true });
}

async function handlePublish(env, request, auth) {
  if (!hasPermission(auth, "content.publish")) {
    await audit(env, auth.userId, "publish.denied", "publish_job", null, {});
    return json({ error: "Publishing requires Publisher or Owner permission." }, 403);
  }
  await requireCsrf(request, auth);
  const jobId = id("pub");
  await env.DB.prepare(
    `INSERT INTO publish_jobs (id, requested_by, status, started_at, finished_at, validation_json)
     VALUES (?, ?, 'blocked', ?, ?, ?)`,
  )
    .bind(jobId, auth.userId, now(), now(), JSON.stringify({ reason: "public publishing is not connected" }))
    .run();
  await audit(env, auth.userId, "publish.blocked", "publish_job", jobId, { connected: false });
  return json(
    {
      error: "Publishing is not connected to the public website yet.",
      publishingConnected: false,
      jobId,
    },
    409,
  );
}

async function handleMediaUpload(env, request, auth) {
  if (!hasPermission(auth, "media.write")) return json({ error: "You do not have permission to do that." }, 403);
  await requireCsrf(request, auth);
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 2_200_000) return json({ error: "Images must be 2 MB or smaller." }, 413);
  const type = request.headers.get("Content-Type") || "";
  if (!type.includes("multipart/form-data")) return json({ error: "Upload a file as multipart form data." }, 400);
  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "Choose an image file." }, 400);
  const allowed = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
  };
  const ext = allowed[file.type];
  if (!ext) return json({ error: "Use a PNG, JPEG, or WebP image." }, 400);
  if (file.size <= 0 || file.size > 2_000_000) return json({ error: "Images must be 2 MB or smaller." }, 400);
  const mediaId = id("med");
  const key = `uploads/${mediaId}.${ext}`;
  await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  await env.DB.prepare(
    `INSERT INTO media (id, r2_key, filename, mime_type, byte_size, alt_text, status, uploaded_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'uploaded', ?, ?)`,
  )
    .bind(mediaId, key, String(file.name || `upload.${ext}`).slice(0, 180), file.type, file.size, String(form.get("altText") || "").slice(0, 180), auth.userId, now())
    .run();
  await audit(env, auth.userId, "media.uploaded", "media", mediaId, { mimeType: file.type, byteSize: file.size });
  return json({ ok: true, id: mediaId }, 201);
}

async function routeApi(env, request, url) {
  if (url.pathname === "/api/health" && request.method === "GET") return handleHealth(env);
  if (url.pathname === "/api/setup" && request.method === "POST") return handleSetup(env, request);
  if (!loginRequired(env) && (
    url.pathname === "/api/login" ||
    url.pathname === "/api/login/totp" ||
    url.pathname === "/api/csrf" ||
    url.pathname === "/api/2fa/setup" ||
    url.pathname === "/api/2fa/confirm" ||
    url.pathname === "/api/logout"
  )) {
    return json({ error: "Sign-in is off for now.", loginRequired: false }, 404);
  }
  if (url.pathname === "/api/login" && request.method === "POST") {
    const csrf = await issueAnonymousCsrf(request);
    if (csrf) return csrf;
    return handleLogin(env, request);
  }
  if (url.pathname === "/api/csrf" && request.method === "GET") {
    const token = randomToken();
    const secure = isSecureRequest(request);
    return json(
      { csrfToken: token },
      200,
      { "Set-Cookie": cookie("vh_admin_csrf", token, { maxAge: 1800, secure, httpOnly: false }) },
    );
  }
  if (url.pathname === "/api/login/totp" && request.method === "POST") return handleTotpLogin(env, request);
  if (url.pathname === "/api/2fa/setup" && request.method === "POST") {
    return handleTotpSetup(env, request);
  }
  if (url.pathname === "/api/2fa/confirm" && request.method === "POST") return handleTotpConfirm(env, request);
  if (url.pathname === "/api/logout" && request.method === "POST") return handleLogout(env, request);

  const auth = await requireAuth(env, request);
  if (loginRequired(env) && auth.roles.includes("owner") && !auth.totpEnabled && !url.pathname.startsWith("/api/2fa/")) {
    return json({ error: "Owner accounts must finish two-factor setup.", enroll: true }, 403);
  }
  if (url.pathname === "/api/me" && request.method === "GET") {
    if (auth.openAccess) return json({ user: publicUser(auth), csrfToken: "open-access", loginRequired: false });
    const csrf = randomToken();
    await env.DB.prepare("UPDATE sessions SET csrf_hash = ? WHERE id = ?").bind(await sha256Hex(csrf), auth.sessionId).run();
    return json({ user: publicUser(auth), csrfToken: csrf, loginRequired: true });
  }
  if (url.pathname === "/api/overview" && request.method === "GET") return handleOverview(env, auth);
  if (url.pathname.startsWith("/api/modules/") && request.method === "GET") {
    return handleModule(env, auth, url.pathname.slice("/api/modules/".length));
  }
  if (url.pathname === "/api/users" && (request.method === "GET" || request.method === "POST")) {
    return handleUsers(env, request, auth);
  }
  const userMatch = url.pathname.match(/^\/api\/users\/([^/]+)$/);
  if (userMatch && request.method === "PATCH") return handleUserPatch(env, request, auth, userMatch[1]);
  if (url.pathname === "/api/activity" && request.method === "GET") return handleActivity(env, auth);
  if (url.pathname === "/api/settings" && (request.method === "GET" || request.method === "POST")) {
    return handleSettings(env, request, auth);
  }
  if (url.pathname === "/api/backup" && request.method === "POST") return handleBackup(env, request, auth);
  if (url.pathname === "/api/revisions" && request.method === "GET") return handleRevisions(env, auth);
  const revisionMatch = url.pathname.match(/^\/api\/revisions\/([^/]+)\/rollback$/);
  if (revisionMatch && request.method === "POST") return handleRollback(env, request, auth, revisionMatch[1]);
  if (url.pathname === "/api/publish" && request.method === "POST") return handlePublish(env, request, auth);
  if (url.pathname === "/api/media" && request.method === "POST") return handleMediaUpload(env, request, auth);
  if (url.pathname === "/api/session/csrf" && request.method === "POST") {
    await requireCsrf(request, auth);
    const csrf = randomToken();
    await env.DB.prepare("UPDATE sessions SET csrf_hash = ? WHERE id = ?").bind(await sha256Hex(csrf), auth.sessionId).run();
    return json({ csrfToken: csrf });
  }
  return json({ error: "Not found." }, 404);
}

async function issueAnonymousCsrf(request) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const header = request.headers.get("X-CSRF-Token") || "";
  if (!cookies.vh_admin_csrf || !header || cookies.vh_admin_csrf !== header) {
    return json({ error: "CSRF token is missing or invalid." }, 403);
  }
  return null;
}

async function serveAsset(env, request, url) {
  if (!loginRequired(env) && (url.pathname === "/" || url.pathname === "/index.html")) {
    return withSecurityHeaders(await env.ASSETS.fetch(new Request(new URL("/app.html", url.origin), request)));
  }
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  const asset = await env.ASSETS.fetch(new Request(new URL(path, url.origin), request));
  if (asset.status === 404 && !path.includes(".")) {
    if (!loginRequired(env)) {
      return withSecurityHeaders(await env.ASSETS.fetch(new Request(new URL("/app.html", url.origin), request)));
    }
    const cookies = parseCookies(request.headers.get("Cookie"));
    const auth = await loadSession(env, cookies[SESSION_COOKIE]);
    if (!auth) return withSecurityHeaders(Response.redirect(new URL("/", url.origin), 302));
    return withSecurityHeaders(await env.ASSETS.fetch(new Request(new URL("/app.html", url.origin), request)));
  }
  if (loginRequired(env) && (path === "/app.html" || path.startsWith("/app"))) {
    const cookies = parseCookies(request.headers.get("Cookie"));
    const auth = await loadSession(env, cookies[SESSION_COOKIE]);
    if (!auth || (auth.roles.includes("owner") && !auth.totpEnabled)) {
      return withSecurityHeaders(Response.redirect(new URL("/", url.origin), 302));
    }
  }
  return withSecurityHeaders(asset);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/health" && request.method === "GET") return handleHealth(env);
      if (url.pathname.startsWith("/api/")) {
        requireEnv(env);
        return await routeApi(env, request, url);
      }
      return await serveAsset(env, request, url);
    } catch (error) {
      const status = error.status || 500;
      const message = status === 500 ? "The admin service could not complete that request." : error.message;
      return json({ error: message }, status);
    }
  },
};
