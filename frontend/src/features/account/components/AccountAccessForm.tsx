"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { accountErrorText, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "../accountRules";
import { useAccount } from "../hooks/useAccount";
import { register, signIn } from "../services/accountService";
import { AccountField } from "./AccountField";

export type AccountAccessMode = "login" | "create";

type Props = {
  mode: AccountAccessMode;
  onModeChange: (mode: AccountAccessMode) => void;
  onDone: () => void;
};

/** Log in or create an account. */
export function AccountAccessForm({ mode, onModeChange, onDone }: Props) {
  const { customer, setCustomer } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const creating = mode === "create";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setError(null);
    setPending(true);
    try {
      setCustomer(
        creating
          ? await register({
              email: text("email"),
              password: text("password"),
              firstName: text("firstName"),
              lastName: text("lastName"),
              phone: text("phone"),
            })
          : await signIn(text("email"), text("password")),
      );
      onDone();
    } catch (cause) {
      setError(accountErrorText(cause));
      setPending(false);
    }
  }

  if (customer && !pending) {
    return (
      <p className="mt-4 text-sm text-secondary">
        You are logged in as {customer.email}.{" "}
        <Link href="/account" className="font-bold text-brand hover:underline">
          Go to your account
        </Link>
      </p>
    );
  }

  return (
    <>
      <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-4">
        {creating ? (
          <div className="grid grid-cols-2 gap-3">
            <AccountField label="First name" name="firstName" autoComplete="given-name" maxLength={60} required />
            <AccountField label="Last name" name="lastName" autoComplete="family-name" maxLength={60} required />
          </div>
        ) : null}
        <AccountField label="Email" name="email" type="email" autoComplete="email" maxLength={254} required />
        {creating ? (
          <AccountField label="Phone" hint="optional" name="phone" type="tel" autoComplete="tel" maxLength={30} />
        ) : null}
        <AccountField
          key={mode}
          label="Password"
          hint={creating ? `at least ${MIN_PASSWORD_LENGTH} characters` : undefined}
          name="password"
          type="password"
          autoComplete={creating ? "new-password" : "current-password"}
          minLength={creating ? MIN_PASSWORD_LENGTH : undefined}
          maxLength={MAX_PASSWORD_LENGTH}
          required
        />
        {error ? <p role="alert" className="text-sm text-error">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Please wait…" : creating ? "Create account" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-secondary">
        {creating ? "Already have an account?" : "New to Crunchicks?"}{" "}
        <button
          type="button"
          disabled={pending}
          className="font-bold text-brand hover:underline"
          onClick={() => {
            setError(null);
            onModeChange(creating ? "login" : "create");
          }}
        >
          {creating ? "Log in" : "Create an account"}
        </button>
      </p>
    </>
  );
}
