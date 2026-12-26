import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl">Log in</h1>
      <p className="mt-2 text-muted">Use your campus account to request or manage equipment loans.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
