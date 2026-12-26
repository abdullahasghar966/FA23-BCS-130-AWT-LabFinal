import Link from "next/link";
import { APP_NAME } from "@/lib/site";

export function Navbar() {
  return (
    <header className="border-b border-line bg-card">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
        <Link href="/" className="mr-auto font-display text-lg font-bold text-brand">
          {APP_NAME}
        </Link>
        <Link href="/resources" className="py-2 font-medium hover:text-brand">
          Equipment
        </Link>
        <Link href="/dashboard" prefetch={false} className="py-2 font-medium hover:text-brand">
          My loans
        </Link>
      </nav>
    </header>
  );
}
