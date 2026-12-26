import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import type { Logger } from "pino";
import { apiFetch } from "./api";
import { logger } from "./logger";
import type { Role } from "./types";

export type RouteContext = { log: Logger; correlationId: string };

export const problem = (status: number, message: string) =>
  NextResponse.json({ status, message }, { status, headers: { "Cache-Control": "no-store" } });

/** Logs the start and end of a request. Every line carries its correlation ID. */
export async function withLogging(
  req: NextRequest,
  handler: (context: RouteContext) => Promise<NextResponse>,
): Promise<NextResponse> {
  const started = performance.now();
  // The middleware has already set this header.
  const correlationId = req.headers.get("x-correlation-id") ?? randomUUID();
  const log = logger.child({ correlationId, method: req.method, path: req.nextUrl.pathname });

  log.info("request received");
  let res: NextResponse;
  try {
    res = await handler({ log, correlationId });
  } catch (err) {
    log.error({ err }, "request failed");
    res = problem(502, "The booking service is not responding. Please try again.");
  }
  log.info({ status: res.status, durationMs: Math.round(performance.now() - started) }, "request completed");
  return res;
}

/**
 * Checks the signed-in role on the server, then forwards the request to the API with the
 * user's token. The API's status and body are passed back unchanged, so its 409 message
 * reaches the form exactly as written.
 */
export async function forwardAs(
  role: Role,
  req: NextRequest,
  { log, correlationId }: RouteContext,
  path: string,
  init: RequestInit = {},
): Promise<NextResponse> {
  const token = await getToken({ req });
  if (!token || token.accessTokenExpires <= Date.now()) {
    log.warn("not logged in, or the session has expired");
    return problem(401, "Your session has expired. Please log in again.");
  }
  if (token.role !== role) {
    log.warn({ role: token.role, required: role }, "role not allowed");
    return problem(403, `Only ${role} accounts can do this.`);
  }

  const res = await apiFetch(path, { ...init, token: token.accessToken, correlationId, cache: "no-store" });
  log.info({ apiPath: path, apiStatus: res.status, user: token.username }, "API responded");
  return passThrough(res);
}

export async function passThrough(res: Response) {
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}
