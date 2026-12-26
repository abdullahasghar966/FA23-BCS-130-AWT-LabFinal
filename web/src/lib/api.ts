import type { PageMeta, Resource } from "./types";

// Server-only: the browser never sees API_BASE_URL or an access token.

type ApiInit = RequestInit & { token?: string; correlationId?: string };

/** Calls the booking API and returns the raw response. */
export function apiFetch(path: string, { token, correlationId, ...init }: ApiInit = {}) {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("API_BASE_URL is not set");

  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (correlationId) headers.set("x-correlation-id", correlationId);

  return fetch(`${base.replace(/\/+$/, "")}/api/v1${path}`, {
    signal: AbortSignal.timeout(10_000),
    ...init,
    headers,
  });
}

export async function listResources(
  query: { page?: number; limit?: number; q?: string },
  init: ApiInit = {},
): Promise<{ data: Resource[]; meta: PageMeta }> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, String(value));
  const res = await apiFetch(`/resources?${params}`, init);
  if (!res.ok) throw new Error(`The API returned ${res.status} for the equipment list`);
  return res.json();
}

/** Returns null when the API says the equipment does not exist. */
export async function getResource(id: string, init: ApiInit = {}): Promise<Resource | null> {
  const res = await apiFetch(`/resources/${encodeURIComponent(id)}`, init);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`The API returned ${res.status} for equipment ${id}`);
  return (await res.json()).data;
}
