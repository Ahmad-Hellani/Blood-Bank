// frontend/js/api.js - one fetch wrapper for every backend call
const BASE = "../backend/api/"; // frontend/index.html -> backend/api/

export async function api(name, { method = "GET", query = {}, body } = {}) {
  const qs = new URLSearchParams(query).toString();
  const res = await fetch(`${BASE}${name}.php${qs ? "?" + qs : ""}`, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: "Bad server response" }));
  if (!res.ok)
    throw Object.assign(new Error(data.error || "Error"), {
      status: res.status,
    });
  return data;
}
