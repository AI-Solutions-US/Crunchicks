"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { isApiError } from "@/src/lib/api/errors";
import { signIn } from "../services/staffService";

export function SignInForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setPending(true);
    try {
      await signIn(String(form.get("email")), String(form.get("password")));
      // A full load, so no page cached for the previous session is reused.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/cms");
    } catch (cause) {
      setError(
        isApiError(cause) && (cause.status === 401 || cause.status === 429)
          ? cause.message
          : "Unable to sign in right now. Please try again.",
      );
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-5">
      <label className="block text-sm font-bold text-primary">
        Email
        <Input
          name="email"
          type="email"
          autoComplete="username"
          required
          className="mt-2 font-normal"
        />
      </label>
      <label className="block text-sm font-bold text-primary">
        Password
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-2 font-normal"
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
