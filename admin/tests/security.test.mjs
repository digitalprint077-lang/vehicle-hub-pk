import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import test from "node:test";

const BASE = "http://127.0.0.1:8788";
const BOOTSTRAP = process.env.BOOTSTRAP_TOKEN || "local-bootstrap-token-for-tests-only";

function cookieJar() {
  const cookies = new Map();
  return {
    store(response) {
      const raw = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
      for (const entry of raw) {
        const pair = entry.split(";")[0];
        const index = pair.indexOf("=");
        cookies.set(pair.slice(0, index), pair.slice(index + 1));
      }
    },
    header() {
      return [...cookies.entries()].map(([key, value]) => `${key}=${value}`).join("; ");
    },
  };
}

async function request(path, { method = "GET", body, headers = {}, jar } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(jar ? { Cookie: jar.header() } : {}),
      ...headers,
    },
    body,
  });
  if (jar) jar.store(response);
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { response, data };
}

function base32Decode(input) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of input.replace(/=+$/g, "")) {
    value = (value << 5) | alphabet.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function totp(secret) {
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buffer = Buffer.alloc(8);
  buffer.writeUInt32BE(counter, 4);
  const hmac = createHmac("sha1", base32Decode(secret)).update(buffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(code % 1000000).padStart(6, "0");
}

async function waitForHealth() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const { response, data } = await request("/health");
      if (response.ok && data.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error("Admin Worker did not become healthy.");
}

async function csrf(jar) {
  const { data } = await request("/api/csrf", { jar });
  return data.csrfToken;
}

test("admin security foundation", async (t) => {
  await waitForHealth();

  await t.test("health reports database and disconnected publishing", async () => {
    const { response, data } = await request("/health");
    assert.equal(response.status, 200);
    assert.equal(data.service, "vehicle-hub-pk-admin");
    assert.equal(data.database, "ok");
    assert.equal(data.publishingConnected, false);
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });

  await t.test("unauthenticated API calls are rejected", async () => {
    const { response } = await request("/api/overview");
    assert.equal(response.status, 401);
  });

  await t.test("login without CSRF is rejected", async () => {
    const { response } = await request("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    assert.equal(response.status, 403);
  });

  const ownerJar = cookieJar();
  await t.test("bootstrap creates the first owner", async () => {
    const { response, data } = await request("/api/setup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Bootstrap-Token": BOOTSTRAP,
      },
      body: JSON.stringify({
        email: "owner@example.com",
        displayName: "Owner",
        password: "correct horse battery",
      }),
    });
    assert.equal(response.status, 201);
    assert.equal(data.ok, true);
  });

  let ownerCsrf = "";
  await t.test("owner password login requires authenticator enrollment", async () => {
    const token = await csrf(ownerJar);
    const { response, data } = await request("/api/login", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    assert.equal(response.status, 200);
    assert.equal(data.requiresTotp, true);
    assert.equal(data.totpEnrolled, false);
    ownerCsrf = data.csrfToken;
    const blocked = await request("/api/overview", { jar: ownerJar });
    assert.equal(blocked.response.status, 401);
  });

  await t.test("owner can enroll TOTP and open a session", async () => {
    const setup = await request("/api/2fa/setup", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": ownerCsrf },
      body: "{}",
    });
    assert.equal(setup.response.status, 200);
    const confirm = await request("/api/2fa/confirm", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": ownerCsrf },
      body: JSON.stringify({ code: totp(setup.data.secret) }),
    });
    assert.equal(confirm.response.status, 200);
    assert.equal(confirm.data.recoveryCodes.length, 8);
    ownerCsrf = confirm.data.csrfToken;
    const me = await request("/api/me", { jar: ownerJar });
    assert.equal(me.response.status, 200);
    assert.deepEqual(me.data.user.roles, ["owner"]);
    ownerCsrf = me.data.csrfToken;
  });

  await t.test("owner can create an editor and publishing stays blocked", async () => {
    const created = await request("/api/users", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": ownerCsrf },
      body: JSON.stringify({
        email: "editor@example.com",
        displayName: "Editor",
        password: "editor password 12",
        role: "editor",
      }),
    });
    assert.equal(created.response.status, 201);

    const publish = await request("/api/publish", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": ownerCsrf },
      body: "{}",
    });
    assert.equal(publish.response.status, 409);
    assert.equal(publish.data.publishingConnected, false);
  });

  await t.test("editor cannot publish or manage users", async () => {
    const jar = cookieJar();
    const token = await csrf(jar);
    const login = await request("/api/login", {
      method: "POST",
      jar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
      body: JSON.stringify({ email: "editor@example.com", password: "editor password 12" }),
    });
    assert.equal(login.response.status, 200);
    const me = await request("/api/me", { jar });
    const editorCsrf = me.data.csrfToken;
    const users = await request("/api/users", { jar });
    assert.equal(users.response.status, 403);
    const publish = await request("/api/publish", {
      method: "POST",
      jar,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": editorCsrf },
      body: "{}",
    });
    assert.equal(publish.response.status, 403);
  });

  await t.test("mutating requests without CSRF are rejected", async () => {
    const { response } = await request("/api/publish", {
      method: "POST",
      jar: ownerJar,
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(response.status, 403);
  });

  await t.test("repeated failed logins are rate limited", async () => {
    let last = 0;
    for (let i = 0; i < 6; i += 1) {
      const jar = cookieJar();
      const token = await csrf(jar);
      const attempt = await request("/api/login", {
        method: "POST",
        jar,
        headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
        body: JSON.stringify({ email: "missing@example.com", password: "wrong password 12" }),
      });
      last = attempt.response.status;
    }
    assert.equal(last, 429);
  });

  await t.test("dashboard shell is not served without a session", async () => {
    const response = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
    assert.equal(response.status, 302);
  });
});
