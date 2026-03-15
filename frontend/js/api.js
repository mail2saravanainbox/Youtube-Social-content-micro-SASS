const BASE = "/api";

async function apiFetch(path, options = {}) {
  const token = localStorage.getItem("jwt_token");
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem("jwt_token");
    window.location.href = "/";
    return;
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Request failed");
  }
  return data;
}

function requireAuth() {
  if (!localStorage.getItem("jwt_token")) {
    window.location.href = "/";
  }
}
