import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/api";
import { withLogging } from "@/lib/route";

export const dynamic = "force-dynamic";

export const GET = (req: NextRequest) =>
  withLogging(req, async ({ log, correlationId }) => {
    const started = performance.now();
    let up = false;
    try {
      const res = await apiFetch("/health", {
        correlationId,
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      up = res.ok;
      log.info({ apiStatus: res.status, up }, "API dependency checked");
    } catch (err) {
      log.error({ err, up }, "API dependency is unreachable");
    }

    return NextResponse.json(
      {
        status: up ? "ok" : "unavailable",
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        dependencies: {
          api: { status: up ? "up" : "down", latencyMs: Math.round(performance.now() - started) },
        },
      },
      { status: up ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  });
