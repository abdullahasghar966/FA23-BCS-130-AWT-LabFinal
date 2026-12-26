"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import { BookingForm } from "@/components/BookingForm";
import { BookingList } from "@/components/BookingList";
import { fetchJson, HttpError } from "@/lib/client";
import type { Booking, NewBooking, Resource } from "@/lib/types";

const BOOKINGS = ["bookings", "mine"];
const RESOURCES = ["resources"];

export function Dashboard() {
  const { data: session } = useSession();
  if (session?.user.role === "staff") {
    return (
      <div className="card p-8 text-center">
        <h2 className="text-xl">Staff accounts do not have loans</h2>
        <p className="mt-2 text-muted">Student requests are on the staff page.</p>
        <Link href="/staff" className="btn-primary mt-4">
          Manage loans
        </Link>
      </div>
    );
  }
  return <StudentLoans />;
}

function StudentLoans() {
  const queryClient = useQueryClient();
  const initialResourceId = useSearchParams().get("resourceId") ?? "";
  const [formKey, setFormKey] = useState(0);

  const bookings = useQuery({
    queryKey: BOOKINGS,
    queryFn: () => fetchJson<{ data: Booking[] }>("/api/bookings").then((body) => body.data),
  });
  const resources = useQuery({
    queryKey: RESOURCES,
    queryFn: () => fetchJson<{ data: Resource[] }>("/api/resources").then((body) => body.data),
  });

  const createBooking = useMutation({
    mutationFn: (booking: NewBooking) =>
      fetchJson<{ data: Booking }>("/api/bookings", { method: "POST", body: JSON.stringify(booking) }),

    // Optimistic update: show the loan at once, before the API answers.
    onMutate: async (booking) => {
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS);
      const optimistic: Booking = {
        ...booking,
        id: `saving-${Date.now()}`,
        resourceName: resources.data?.find((r) => r.id === booking.resourceId)?.name ?? "New loan",
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<Booking[]>(BOOKINGS, [optimistic, ...(previous ?? [])]);
      return { previous };
    },
    // Rollback: put the list back exactly as it was.
    onError: (_error, _booking, context) => {
      queryClient.setQueryData(BOOKINGS, context?.previous ?? []);
    },
    onSuccess: () => setFormKey((key) => key + 1), // A new key clears the form.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: BOOKINGS }),
        queryClient.invalidateQueries({ queryKey: RESOURCES }),
      ]),
  });

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
      <div>
        {resources.isPending ? (
          <Skeleton label="Loading equipment" rows={4} />
        ) : resources.isError ? (
          <LoadError error={resources.error} onRetry={() => resources.refetch()} />
        ) : (
          <BookingForm
            key={formKey}
            resources={resources.data}
            initialResourceId={formKey === 0 ? initialResourceId : ""}
            isPending={createBooking.isPending}
            serverError={createBooking.error?.message}
            onSubmit={(booking) => createBooking.mutate(booking)}
          />
        )}
        <p role="status" className="mt-3 text-sm font-medium text-ok">
          {createBooking.isSuccess && `Loan requested: ${createBooking.data.data.resourceName}.`}
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-xl">Your loans</h2>
        {bookings.isPending ? (
          <Skeleton label="Loading your loans" rows={3} />
        ) : bookings.isError ? (
          <LoadError error={bookings.error} onRetry={() => bookings.refetch()} />
        ) : (
          <BookingList bookings={bookings.data} />
        )}
      </section>
    </div>
  );
}

export function Skeleton({ label, rows }: { label: string; rows: number }) {
  return (
    <div role="status" className="card space-y-4 p-5">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-line/60 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const expired = error instanceof HttpError && error.status === 401;
  return (
    <div role="alert" className="alert-error">
      <p className="font-medium">{error.message}</p>
      {expired ? (
        <a href="/login?callbackUrl=/dashboard" className="btn-secondary mt-3">
          Log in again
        </a>
      ) : (
        <button onClick={onRetry} className="btn-secondary mt-3">
          Try again
        </button>
      )}
    </div>
  );
}
