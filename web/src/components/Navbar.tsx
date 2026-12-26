"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { APP_NAME } from "@/lib/site";

// A Client Component because it shows who is logged in. Reading the session on the
// server here would make every page dynamic (see DECISIONS.md).
export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const links =
    session?.user.role === "staff"
      ? [["/resources", "Equipment"], ["/staff", "Manage loans"]]
      : [["/resources", "Equipment"], ["/dashboard", "My loans"]];

  return (
    <header className="border-b border-line bg-card">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5">
        <Link href="/" className="mr-auto py-2 font-display text-lg font-bold text-brand">
          {APP_NAME}
        </Link>
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            className="border-b-2 border-transparent py-2 font-medium hover:text-brand aria-[current=page]:border-brand"
          >
            {label}
          </Link>
        ))}
        {session ? (
          <span className="flex items-center gap-3">
            <span className="text-sm text-muted">{session.user.username}</span>
            <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-secondary">
              Log out
            </button>
          </span>
        ) : (
          <Link href="/login" className={`btn-primary ${status === "loading" ? "invisible" : ""}`}>
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
