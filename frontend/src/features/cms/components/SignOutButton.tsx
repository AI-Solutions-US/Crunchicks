"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { useToast } from "@/src/components/shared/ToastProvider";
import { signOut } from "../services/staffService";

export function SignOutButton() {
  const { showToast } = useToast();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      await signOut();
      // A full load, so no page cached for the previous session is reused.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/cms/login");
    } catch {
      showToast("Unable to sign out. Please try again.");
      setPending(false);
    }
  }

  return (
    <Button variant="ghost" className="px-3 font-medium text-secondary" onClick={handleClick} disabled={pending}>
      Sign out
    </Button>
  );
}
