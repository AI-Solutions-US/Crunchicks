"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Card } from "@/src/components/ui/Card";
import { restoreMenuVersion } from "../services/operationsService";
import type { MenuVersion } from "../types/operations.types";
import { cmsErrorText } from "./cmsErrorText";
import { LocalTime } from "./LocalTime";

/** Menus that imports replaced, each of which can be made live again. */
export function MenuVersions({ versions }: { versions: MenuVersion[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const current = versions.find((version) => version.current);

  async function restore(version: MenuVersion) {
    if (!current) return;
    const missing = version.restaurantsWithoutPrices;
    const warning = missing.length > 0 ? `\n\nThese restaurants have no prices in it and would show an empty menu: ${missing.join(", ")}.` : "";
    if (!window.confirm(`Make menu ${version.version} live in every restaurant? The current menu is kept, so you can switch back.${warning}`)) return;
    setPending(true);
    setMessage(null);
    try {
      await restoreMenuVersion(version.id, current.id);
      setMessage({ ok: true, text: `Menu ${version.version} is live.` });
      router.refresh();
    } catch (cause) {
      setMessage({ ok: false, text: cmsErrorText(cause) });
    } finally {
      setPending(false);
    }
  }

  if (versions.length === 0) return null;

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-primary">Earlier menus</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary">
        Each import keeps the menu it replaced, with its prices and edits. Restaurant details are not part of a menu.
      </p>
      {message ? (
        <p role={message.ok ? "status" : "alert"} className={`mt-3 text-sm font-bold ${message.ok ? "text-primary" : "text-error"}`}>{message.text}</p>
      ) : null}
      <ul className="mt-4 divide-y divide-border">
        {versions.map((version) => (
          <li key={version.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div className="text-sm">
              <p className="font-bold text-primary">Menu {version.version}{version.current ? " (live now)" : ""}</p>
              <p className="text-secondary">{version.products} products · added <LocalTime iso={version.createdAt} /></p>
            </div>
            {version.current ? null : (
              <Button variant="secondary" disabled={pending} onClick={() => restore(version)}>Restore</Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
