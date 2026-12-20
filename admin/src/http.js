const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

export function json(data, status = 200, headers = {}) {
  const responseHeaders = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...SECURITY_HEADERS,
  });
  const extra = headers instanceof Headers ? headers : new Headers(headers);
  extra.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie") responseHeaders.set(key, value);
  });
  const cookies = typeof extra.getSetCookie === "function" ? extra.getSetCookie() : [];
  if (cookies.length) {
    for (const cookieValue of cookies) responseHeaders.append("Set-Cookie", cookieValue);
  } else if (extra.get("set-cookie")) {
    responseHeaders.append("Set-Cookie", extra.get("set-cookie"));
  }
  return new Response(JSON.stringify(data), { status, headers: responseHeaders });
}

export function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  if (!headers.has("Cache-Control")) headers.set("Cache-Control", "no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

export function cookie(name, value, { maxAge, secure, httpOnly = true } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "SameSite=Strict"];
  if (httpOnly) parts.push("HttpOnly");
  if (secure) parts.push("Secure");
  if (typeof maxAge === "number") parts.push(`Max-Age=${maxAge}`);
  return parts.join("; ");
}

export function clearCookie(name, secure) {
  return cookie(name, "", { maxAge: 0, secure });
}

export async function readJson(request, limit = 32_768) {
  const length = Number(request.headers.get("content-length") || "0");
  if (length > limit) {
    const error = new Error("Request body is too large.");
    error.status = 413;
    throw error;
  }
  const text = await request.text();
  if (text.length > limit) {
    const error = new Error("Request body is too large.");
    error.status = 413;
    throw error;
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const error = new Error("Request body must be JSON.");
    error.status = 400;
    throw error;
  }
}

export function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "local";
}

export function isSecureRequest(request) {
  return new URL(request.url).protocol === "https:";
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 190;
}

export function validPassword(password) {
  return typeof password === "string" && password.length >= 12 && password.length <= 200;
}
