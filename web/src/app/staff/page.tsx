import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { getToken } from "next-auth/jwt";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { authOptions } from "@/lib/auth";
import { logger } from "@/lib/logger";
import type { Booking } from "@/lib/types";
import { StatusActions } from "./StatusActions";

export const metadata: Metadata = { title: "Manage loans" };

// SSR: private data, so it is fetched for each request and never cached.
export const dynamic = "force-dynamic";

async function loadLoans(): Promise<Booking[]> {
  // The role is checked again here. The middleware alone is not trusted.
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/staff");
  if (session.user.role !== "staff") redirect("/forbidden");

  const requestHeaders = await headers();
  const correlationId = requestHeaders.get("x-correlation-id") ?? undefined;
  const log = logger.child({ correlationId, path: "/staff" });

  // The access token is not part of the session, so read it from the encrypted cookie.
  const req = new NextRequest("http://localhost/staff", { headers: { cookie: (await cookies()).toString() } });
  const token = await getToken({ req });
  const res = await apiFetch("/bookings", { token: token?.accessToken, correlationId, cache: "no-store" });
  log.info({ apiStatus: res.status, user: session.user.username }, "staff loans loaded");
  if (res.status === 401) redirect("/login?callbackUrl=/staff");
  if (!res.ok) throw new Error(`The API returned ${res.status} for the staff loans`);
  return (await res.json()).data;
}

export default async function StaffPage() {
  const loans = await loadLoans();

  return (
    <>
      <h1 className="text-3xl">Manage loans</h1>
      <p className="mt-2 text-muted">Approve requests, hand over equipment and record returns. A status only moves forward.</p>

      {loans.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <h2 className="text-xl">No loans yet</h2>
          <p className="mt-1 text-muted">Requests appear here when students make them.</p>
        </div>
      ) : (
        <ul aria-label="All loans" className="card mt-6 divide-y divide-line">
          {loans.map((loan) => (
            <li key={loan.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_8rem_15rem] sm:items-center">
              <div className="min-w-0">
                <h2 className="font-sans text-base font-semibold">{loan.resourceName}</h2>
                <p className="text-sm text-muted">
                  {loan.student?.name} · {loan.quantity} {loan.quantity === 1 ? "unit" : "units"}
                </p>
                {loan.note && <p className="mt-1 text-sm break-words">{loan.note}</p>}
              </div>
              <div>
                <StatusBadge status={loan.status} />
              </div>
              <StatusActions booking={loan} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
