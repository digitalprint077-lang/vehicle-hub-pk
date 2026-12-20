const errorEl = document.getElementById("auth-error");
const loginForm = document.getElementById("login-form");
const totpForm = document.getElementById("totp-form");
const enrollForm = document.getElementById("enroll-form");
const recoveryBox = document.getElementById("recovery-box");

let csrfToken = "";

function showError(message) {
  errorEl.textContent = message || "";
}

async function api(path, options = {}) {
  const headers = Object.assign({ Accept: "application/json" }, options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (csrfToken) headers["X-CSRF-Token"] = csrfToken;
  const response = await fetch(path, Object.assign({ credentials: "same-origin" }, options, { headers }));
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

async function loadCsrf() {
  const data = await api("/api/csrf");
  csrfToken = data.csrfToken;
}

async function startEnrollment() {
  const data = await api("/api/2fa/setup", { method: "POST", body: "{}" });
  document.getElementById("totp-secret").textContent = data.secret;
  document.getElementById("auth-lead").classList.add("hidden");
  loginForm.classList.add("hidden");
  totpForm.classList.add("hidden");
  enrollForm.classList.remove("hidden");
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  const form = new FormData(loginForm);
  try {
    await loadCsrf();
    const data = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    if (data.requiresTotp) {
      csrfToken = data.csrfToken;
      document.getElementById("auth-lead").classList.add("hidden");
      loginForm.classList.add("hidden");
      if (data.totpEnrolled) totpForm.classList.remove("hidden");
      else await startEnrollment();
      return;
    }
    location.href = "/dashboard";
  } catch (error) {
    showError(error.message);
  }
});

totpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  const form = new FormData(totpForm);
  try {
    await api("/api/login/totp", {
      method: "POST",
      body: JSON.stringify({ code: form.get("code"), recoveryCode: form.get("recoveryCode") }),
    });
    location.href = "/dashboard";
  } catch (error) {
    showError(error.message);
  }
});

enrollForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");
  const form = new FormData(enrollForm);
  try {
    const data = await api("/api/2fa/confirm", {
      method: "POST",
      body: JSON.stringify({ code: form.get("code") }),
    });
    document.getElementById("auth-lead").classList.add("hidden");
    enrollForm.classList.add("hidden");
    const list = document.getElementById("recovery-list");
    list.innerHTML = "";
    for (const code of data.recoveryCodes || []) {
      const item = document.createElement("li");
      item.textContent = code;
      list.appendChild(item);
    }
    recoveryBox.classList.remove("hidden");
  } catch (error) {
    showError(error.message);
  }
});

document.getElementById("continue-dashboard").addEventListener("click", () => {
  location.href = "/dashboard";
});

api("/api/me").then(() => {
  location.href = "/dashboard";
}).catch(() => {});
