/** An error response from our own Route Handlers, with the API's message. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Browser fetch for JSON. Throws an HttpError that carries the API's message. */
export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
  } catch {
    throw new HttpError(503, "You appear to be offline. Check your connection and try again.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new HttpError(res.status, body?.message ?? "Something went wrong. Please try again.");
  return body;
}
