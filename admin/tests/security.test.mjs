import assert from "node:assert/strict";
import test from "node:test";

const BASE = "http://127.0.0.1:8788";

async function request(path, { method = "GET", body, headers = {} } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body,
  });
  const text = await response.text();
  let data = text;
  try { data = JSON.parse(text); } catch {}
  return { response, data };
}

test("admin opens without sign-in", async (t) => {
  await t.test("health reports database, disconnected publishing, and login off", async () => {
    const { response, data } = await request("/health");
    assert.equal(response.status, 200);
    assert.equal(data.service, "vehicle-hub-pk-admin");
    assert.equal(data.database, "ok");
    assert.equal(data.publishingConnected, false);
    assert.equal(data.loginRequired, false);
    assert.equal(response.headers.get("x-frame-options"), "DENY");
  });

  await t.test("dashboard is served without a session", async () => {
    const home = await fetch(`${BASE}/`, { redirect: "manual" });
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.match(html, /Dashboard \| Vehicle Hub PK Admin/);
    assert.doesNotMatch(html, /Sign in with an authorized staff account/);

    const dashboard = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
    assert.equal(dashboard.status, 200);
    assert.match(await dashboard.text(), /id="view"/);
  });

  await t.test("overview and identity work without a session", async () => {
    const me = await request("/api/me");
    assert.equal(me.response.status, 200);
    assert.equal(me.data.loginRequired, false);
    assert.deepEqual(me.data.user.roles, ["owner"]);
    assert.equal(me.data.user.loginRequired, false);

    const overview = await request("/api/overview");
    assert.equal(overview.response.status, 200);
    assert.equal(overview.data.publishingConnected, false);
  });

  await t.test("publishing stays blocked without a login", async () => {
    const publish = await request("/api/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(publish.response.status, 409);
    assert.equal(publish.data.publishingConnected, false);
  });

  await t.test("login endpoints stay closed while sign-in is off", async () => {
    const login = await request("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    assert.equal(login.response.status, 404);
    assert.equal(login.data.loginRequired, false);
  });
});
