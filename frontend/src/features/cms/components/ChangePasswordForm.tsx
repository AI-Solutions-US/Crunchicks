"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { isApiError } from "@/src/lib/api/errors";
import { changePassword } from "../services/staffService";

const MIN_LENGTH = 12;

export function ChangePasswordForm() {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const next = String(form.get("new"));
    if (next !== String(form.get("repeat"))) {
      setMessage({ ok: false, text: "The new passwords do not match." });
      return;
    }
    setMessage(null);
    setPending(true);
    try {
      await changePassword(String(form.get("current")), next);
      element.reset();
      setMessage({
        ok: true,
        text: "Password changed. Other devices have been signed out.",
      });
    } catch (cause) {
      setMessage({
        ok: false,
        text:
          isApiError(cause) && cause.status === 401
            ? cause.message
            : "Unable to change the password. Please try again.",
      });
    } finally {
      setPending(false);
    }
  }

  const fields = [
    { name: "current", label: "Current password", autoComplete: "current-password" },
    { name: "new", label: `New password (at least ${MIN_LENGTH} characters)`, autoComplete: "new-password" },
    { name: "repeat", label: "Repeat new password", autoComplete: "new-password" },
  ];

  return (
    <form method="post" onSubmit={handleSubmit} className="max-w-md space-y-5">
      {fields.map((field) => (
        <label key={field.name} className="block text-sm font-bold text-primary">
          {field.label}
          <Input
            name={field.name}
            type="password"
            autoComplete={field.autoComplete}
            minLength={field.name === "current" ? undefined : MIN_LENGTH}
            maxLength={128}
            required
            className="mt-2 font-normal"
          />
        </label>
      ))}
      {message ? (
        <p
          role={message.ok ? "status" : "alert"}
          className={`text-sm ${message.ok ? "text-primary" : "text-error"}`}
        >
          {message.text}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
