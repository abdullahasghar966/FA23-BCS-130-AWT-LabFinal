import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard, Skeleton } from "./Dashboard";

export const metadata: Metadata = { title: "My loans" };

// A static shell. The Client Component inside loads the loans with TanStack Query.
export default function DashboardPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl">My loans</h1>
      <Suspense fallback={<Skeleton label="Loading" rows={4} />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
