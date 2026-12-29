"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/src/components/shared/ToastProvider";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { OrderHistory } from "@/src/features/orders/components/OrderHistory";
import { AccountRewards } from "@/src/features/rewards/presenters/AccountRewards";
import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";
import { isApiError } from "@/src/lib/api/errors";
import { accountErrorText, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "../accountRules";
import { useAccount } from "../hooks/useAccount";
import { changePassword, updateProfile } from "../services/accountService";
import type { Customer } from "../types/account.types";
import { AccountField } from "./AccountField";

type Message = { ok: boolean; text: string };

function FormMessage({ message }: { message: Message | null }) {
  if (!message) return null;
  return (
    <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}>
      {message.text}
    </p>
  );
}

function ProfileForm({ customer }: { customer: Customer }) {
  const { setCustomer, reload } = useAccount();
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMessage(null);
    setPending(true);
    try {
      setCustomer(
        await updateProfile({
          firstName: String(form.get("firstName")),
          lastName: String(form.get("lastName")),
          phone: String(form.get("phone")),
        }),
      );
      setMessage({ ok: true, text: "Your details are saved." });
    } catch (cause) {
      if (isApiError(cause) && cause.status === 401) await reload();
      else setMessage({ ok: false, text: accountErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <AccountField label="First name" name="firstName" autoComplete="given-name" defaultValue={customer.firstName} maxLength={60} required />
        <AccountField label="Last name" name="lastName" autoComplete="family-name" defaultValue={customer.lastName} maxLength={60} required />
      </div>
      <AccountField label="Phone" hint="optional" name="phone" type="tel" autoComplete="tel" defaultValue={customer.phone ?? ""} maxLength={30} />
      <FormMessage message={message} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
    </form>
  );
}

function PasswordForm() {
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setMessage(null);
    setPending(true);
    try {
      await changePassword(String(form.get("current")), String(form.get("new")));
      element.reset();
      setMessage({ ok: true, text: "Password changed. Other devices have been logged out." });
    } catch (cause) {
      setMessage({ ok: false, text: accountErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-4">
      <AccountField label="Current password" name="current" type="password" autoComplete="current-password" maxLength={MAX_PASSWORD_LENGTH} required />
      <AccountField
        label="New password"
        hint={`at least ${MIN_PASSWORD_LENGTH} characters`}
        name="new"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        maxLength={MAX_PASSWORD_LENGTH}
        required
      />
      <FormMessage message={message} />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Change password"}</Button>
    </form>
  );
}

export function AccountPanel() {
  const { status, customer, signOut, reload } = useAccount();
  const { openModal } = useSignupModal();
  const { showToast } = useToast();

  if (status === "loading") return <LoadingState label="Loading your account" />;

  if (!customer) {
    const failed = status === "error";
    return (
      <Card className="p-6">
        <p className="text-sm text-secondary">
          {failed ? "Your account could not be loaded." : "Log in to see your account."}
        </p>
        <Button className="mt-4" onClick={() => (failed ? void reload() : openModal("login"))}>
          {failed ? "Try again" : "Log in"}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <AccountRewards key={`points ${customer.id}`} />
      <OrderHistory key={customer.id} />
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-primary">Your details</h2>
            <p className="mt-1 text-sm text-secondary">{customer.email}</p>
          </div>
          <Button
            variant="secondary"
            onClick={() => signOut().catch(() => showToast("Unable to log out. Please try again."))}
          >
            Log out
          </Button>
        </div>
        <ProfileForm customer={customer} />
      </Card>
      <Card className="p-6">
        <h2 className="text-xl font-bold text-primary">Password</h2>
        <PasswordForm />
      </Card>
    </div>
  );
}
