import type { Metadata } from "next";
import Link from "next/link";
import { Message } from "@/components/Message";

export const metadata: Metadata = { title: "Staff only" };

export default function ForbiddenPage() {
  return (
    <Message title="This page is for staff only" text="Your account does not have the staff role, so you cannot open it.">
      <Link href="/dashboard" prefetch={false} className="btn-primary">
        Go to my loans
      </Link>
    </Message>
  );
}
