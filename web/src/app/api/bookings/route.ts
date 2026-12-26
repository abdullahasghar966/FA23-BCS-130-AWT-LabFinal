import type { NextRequest } from "next/server";
import { forwardAs, withLogging } from "@/lib/route";

export const GET = (req: NextRequest) =>
  withLogging(req, (context) => forwardAs("student", req, context, "/bookings/mine"));

export const POST = (req: NextRequest) =>
  withLogging(req, async (context) =>
    forwardAs("student", req, context, "/bookings", { method: "POST", body: await req.text() }),
  );
