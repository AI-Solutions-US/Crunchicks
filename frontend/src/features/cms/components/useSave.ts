import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoError } from "../preparePhoto";
import { cmsErrorText } from "./cmsErrorText";

/** Runs one change at a time, and keeps what to say about it. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(action: () => Promise<string | void>): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const text = await action();
      if (text) {
        setMessage({ ok: true, text });
        router.refresh();
      }
    } catch (cause) {
      setMessage({ ok: false, text: cause instanceof PhotoError ? cause.message : cmsErrorText(cause) });
    } finally {
      setBusy(false);
    }
  }

  return { busy, message, save };
}
