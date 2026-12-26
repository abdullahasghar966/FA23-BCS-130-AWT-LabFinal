import type { NextRequest } from "next/server";
import { forwardAs, withLogging } from "@/lib/route";

export const PATCH = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  withLogging(req, async (context) => {
    const { id } = await params;
    return forwardAs("staff", req, context, `/bookings/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: await req.text(),
    });
  });
