import type { NextRequest } from "next/server";
import { apiFetch } from "@/lib/api";
import { passThrough, withLogging } from "@/lib/route";

/** The equipment choices for the loan form. */
export const GET = (req: NextRequest) =>
  withLogging(req, async ({ log, correlationId }) => {
    const res = await apiFetch("/resources?limit=50", { correlationId, cache: "no-store" });
    log.info({ apiStatus: res.status }, "API responded");
    return passThrough(res);
  });
