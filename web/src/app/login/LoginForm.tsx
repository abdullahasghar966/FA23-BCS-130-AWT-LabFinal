"use client";

import { useSearchParams } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

/** Only follow callback links that stay on this site. */
function safePath(path: string | null) {
  return path && /^\/(?![/\\])/.test(path) ? path : null;
}

export function LoginForm() {
  const callbackUrl = safePath(useSearchParams().get("callbackUrl"));
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username")).trim();
    const password = String(form.get("password"));
    if (!username || !password) return setError("Enter your username and password.");

    setError("");
    setIsPending(true);
    const result = await signIn("credentials", { username, password, redirect: false }).catch(() => undefined);
    if (result?.ok) {
      const session = await getSession();
      // A full page load, so no page cached before login is reused.
      window.location.assign(callbackUrl ?? (session?.user.role === "staff" ? "/staff" : "/dashboard"));
      return;
    }
    setIsPending(false);
    setError(
      result?.error === "CredentialsSignin"
        ? "Wrong username or password."
        : "The booking service is not responding. Please try again.",
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card mt-6 p-6">
      <label htmlFor="username" className="block font-medium">
        Username
      </label>
      <input id="username" name="username" autoComplete="username" autoCapitalize="none" className="field mt-1" />

      <label htmlFor="password" className="mt-4 block font-medium">
        Password
      </label>
      <input id="password" name="password" type="password" autoComplete="current-password" className="field mt-1" />

      {error && (
        <p role="alert" className="alert-error mt-4">
          {error}
        </p>
      )}
      <button disabled={isPending} className="btn-primary mt-6 w-full">
        {isPending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
