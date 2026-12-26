import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const VALID_ID = /^[\w.-]{1,100}$/;

export async function middleware(req: NextRequest) {
  // Reuse the caller's correlation ID if it is safe to log. Otherwise create one.
  const given = req.headers.get("x-correlation-id") ?? "";
  const correlationId = VALID_ID.test(given) ? given : crypto.randomUUID();
  const withId = (res: NextResponse) => {
    res.headers.set("x-correlation-id", correlationId);
    return res;
  };

  const { pathname, search } = req.nextUrl;
  const isUnder = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  if (isUnder("/dashboard") || isUnder("/staff")) {
    const token = await getToken({ req });
    if (!token || token.accessTokenExpires <= Date.now()) {
      const login = new URL("/login", req.url);
      login.searchParams.set("callbackUrl", pathname + search);
      return withId(NextResponse.redirect(login));
    }
    if (isUnder("/staff") && token.role !== "staff") {
      return withId(NextResponse.redirect(new URL("/forbidden", req.url)));
    }
  }

  // Pass the ID on, so route handlers can log it and forward it to the API.
  const headers = new Headers(req.headers);
  headers.set("x-correlation-id", correlationId);
  return withId(NextResponse.next({ request: { headers } }));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
