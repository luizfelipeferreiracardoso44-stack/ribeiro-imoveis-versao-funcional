const API_URL = "/api";

export function getToken() {
  return sessionStorage.getItem("ribeiro_token");
}

export function setToken(token: string | null) {
  if (token) sessionStorage.setItem("ribeiro_token", token);
  else sessionStorage.removeItem("ribeiro_token");
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    setToken(null);
    if (window.location.pathname !== "/login") window.location.assign("/login");
  }
  if (!response.ok) {
    throw new Error(data.message || `Erro ${response.status}`);
  }
  return data as T;
}
