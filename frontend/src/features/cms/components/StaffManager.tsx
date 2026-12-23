"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { Input } from "@/src/components/ui/Input";
import { createStaff, resetStaffPassword, updateStaff } from "../services/operationsService";
import type { StaffAccount, StaffPassword } from "../types/operations.types";
import type { StaffRole } from "../types/staff.types";
import { cmsErrorText } from "./cmsErrorText";
import { LocalTime } from "./LocalTime";

const roles: { value: StaffRole; label: string }[] = [
  { value: "editor", label: "Staff: orders only" },
  { value: "admin", label: "Administrator: everything" },
];

const fieldClass = "min-h-12 w-full rounded-lg border border-border bg-white px-4 text-base text-primary";

function RoleSelect(props: { name?: string; value?: StaffRole; disabled?: boolean; label: string; onChange?: (role: StaffRole) => void }) {
  return (
    <select
      name={props.name}
      aria-label={props.label}
      value={props.value}
      disabled={props.disabled}
      onChange={(event) => props.onChange?.(event.target.value as StaffRole)}
      className={fieldClass}
    >
      {roles.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
    </select>
  );
}

export function StaffManager({ initial, ownId }: { initial: StaffAccount[]; ownId: string }) {
  const [accounts, setAccounts] = useState(initial);
  const [issued, setIssued] = useState<StaffPassword | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  function store(account: StaffAccount) {
    setAccounts((all) =>
      all.some((item) => item.id === account.id)
        ? all.map((item) => (item.id === account.id ? account : item))
        : [...all, account],
    );
  }

  /** Runs one change; a new password replaces any shown before. */
  async function run(action: () => Promise<string | null>): Promise<boolean> {
    setPending(true);
    setMessage(null);
    setIssued(null);
    try {
      const text = await action();
      if (text) setMessage({ ok: true, text });
      return true;
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
      return false;
    } finally {
      setPending(false);
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const added = await run(async () => {
      const result = await createStaff({
        email: String(form.get("email")),
        displayName: String(form.get("displayName")),
        role: form.get("role") as StaffRole,
      });
      store(result.account);
      setIssued(result);
      return null;
    });
    if (added) element.reset();
  }

  function change(account: StaffAccount, changes: Partial<StaffAccount>, text: string) {
    void run(async () => {
      store(await updateStaff({ ...account, ...changes }));
      return text;
    });
  }

  function toggleStatus(account: StaffAccount) {
    if (account.status === "disabled") {
      change(account, { status: "active" }, `${account.displayName} can sign in again.`);
    } else if (window.confirm(`Disable ${account.displayName}? They are signed out at once.`)) {
      change(account, { status: "disabled" }, `${account.displayName} can no longer sign in.`);
    }
  }

  function reset(account: StaffAccount) {
    if (!window.confirm(`Give ${account.displayName} a new password? The old one stops working and they are signed out.`)) return;
    void run(async () => {
      const result = await resetStaffPassword(account.id);
      store(result.account);
      setIssued(result);
      return null;
    });
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h2 className="text-lg font-bold text-primary">Add a person</h2>
        <form method="post" onSubmit={handleAdd} className="mt-4">
          <fieldset disabled={pending} className="grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="text-sm font-bold text-primary">
              Name
              <Input name="displayName" required maxLength={80} autoComplete="off" className="mt-1.5 font-normal" />
            </label>
            <label className="text-sm font-bold text-primary">
              Email
              <Input name="email" type="email" required maxLength={254} autoComplete="off" className="mt-1.5 font-normal" />
            </label>
            <div className="text-sm font-bold text-primary">
              Role
              <div className="mt-1.5 font-normal"><RoleSelect name="role" label="Role" /></div>
            </div>
            <Button type="submit">Add</Button>
          </fieldset>
        </form>
      </Card>

      <div aria-live="polite">
        {message ? (
          <p role={message.ok ? "status" : "alert"} className={`text-sm font-bold ${message.ok ? "text-primary" : "text-error"}`}>{message.text}</p>
        ) : null}
        {issued ? (
          <Card className="border-brand p-6">
            <h2 className="text-lg font-bold text-primary">Password for {issued.account.displayName}</h2>
            <p className="mt-3 select-all break-all rounded-lg bg-surface px-4 py-3 font-mono text-lg text-primary">{issued.password}</p>
            <p className="mt-3 text-sm text-secondary">
              It is shown only now. Give it to them privately, and ask them to change it under Account after signing in with {issued.account.email}.
            </p>
          </Card>
        ) : null}
      </div>

      <Card className="relative overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-surface text-secondary">
            <tr>
              <th className="px-3 py-3 first:pl-5 last:pr-5 font-bold">Person</th>
              <th className="px-3 py-3 first:pl-5 last:pr-5 font-bold">Role</th>
              <th className="px-3 py-3 first:pl-5 last:pr-5 font-bold">Last sign-in</th>
              <th className="px-3 py-3 first:pl-5 last:pr-5 font-bold">Status</th>
              <th className="px-3 py-3 first:pl-5 last:pr-5"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => {
              const own = account.id === ownId;
              return (
                <tr key={account.id} className="border-t border-border">
                  <td className="px-3 py-3 first:pl-5 last:pr-5">
                    <p className="font-bold text-primary">{account.displayName}{own ? " (you)" : ""}</p>
                    <p className="break-all text-secondary">{account.email}</p>
                  </td>
                  <td className="min-w-64 px-3 py-3 first:pl-5 last:pr-5">
                    <RoleSelect
                      label={`Role of ${account.displayName}`}
                      value={account.role}
                      disabled={own || pending}
                      onChange={(role) => change(account, { role }, `Role of ${account.displayName} changed.`)}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 first:pl-5 last:pr-5 text-primary">{account.lastSignedInAt ? <LocalTime iso={account.lastSignedInAt} /> : "Never"}</td>
                  <td className={`px-3 py-3 first:pl-5 last:pr-5 ${account.status === "active" ? "text-primary" : "text-secondary"}`}>{account.status === "active" ? "Active" : "Disabled"}</td>
                  <td className="px-3 py-3 first:pl-5 last:pr-5">
                    {own ? null : (
                      <div className="flex justify-end gap-2 whitespace-nowrap">
                        <Button variant="secondary" disabled={pending} onClick={() => reset(account)}>New password</Button>
                        <Button variant="secondary" disabled={pending} onClick={() => toggleStatus(account)}>
                          {account.status === "active" ? "Disable" : "Enable"}
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
