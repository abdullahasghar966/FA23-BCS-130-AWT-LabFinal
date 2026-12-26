import type { NextRequest } from "next/server";
import { forwardAs, withLogging } from "@/lib/route";

export const GET = (req: NextRequest) =>
  withLogging(req, (context) => forwardAs("staff", req, context, "/bookings"));
