"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { fetchJson } from "@/lib/client";
import type { Booking, LoanStatus } from "@/lib/types";

// Forward-only, matching the API, which has the final say.
const NEXT: Record<LoanStatus, { status: LoanStatus; label: string }[]> = {
  pending: [
    { status: "approved", label: "Approve" },
    { status: "rejected", label: "Reject" },
  ],
  approved: [{ status: "checked_out", label: "Check out" }],
  checked_out: [{ status: "returned", label: "Mark returned" }],
  returned: [],
  rejected: [],
};

export function StatusActions({ booking }: { booking: Booking }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function move(status: LoanStatus) {
    setError("");
    startTransition(async () => {
      try {
        await fetchJson(`/api/staff/bookings/${booking.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status }),
        });
      } catch (err) {
        setError((err as Error).message);
      }
      startTransition(() => router.refresh());
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {NEXT[booking.status].map(({ status, label }, i) => (
          <button
            key={status}
            disabled={isPending}
            onClick={() => move(status)}
            aria-label={`${label}: ${booking.resourceName} for ${booking.student?.name}`}
            className={i === 0 ? "btn-primary" : "btn-secondary"}
          >
            {label}
          </button>
        ))}
        {NEXT[booking.status].length === 0 && <span className="text-sm text-muted">Closed</span>}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
