import type { Booking } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function BookingList({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) {
    return (
      <div className="card p-8 text-center">
        <h3 className="text-lg">No loans yet</h3>
        <p className="mt-1 text-muted">Choose equipment in the form to request your first loan.</p>
      </div>
    );
  }

  return (
    <ul aria-label="My loans" className="card divide-y divide-line">
      {bookings.map((booking) => {
        const saving = typeof booking.id === "string";
        return (
          <li key={booking.id} className={`flex items-start justify-between gap-4 p-4 ${saving ? "opacity-60" : ""}`}>
            <div className="min-w-0">
              <h3 className="font-sans text-base font-semibold">{booking.resourceName}</h3>
              <p className="text-sm text-muted">
                {booking.quantity} {booking.quantity === 1 ? "unit" : "units"} · {saving ? "Saving…" : formatDate(booking.createdAt)}
              </p>
              {booking.note && <p className="mt-1 text-sm break-words">{booking.note}</p>}
            </div>
            <StatusBadge status={booking.status} />
          </li>
        );
      })}
    </ul>
  );
}
