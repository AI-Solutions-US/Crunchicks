"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/src/components/shared/Icon";

type MenuPickerModalProps = {
  children: ReactNode;
  callbackUrl?: string;
  mode: "intercepted" | "standalone";
};

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MenuPickerModal({
  children,
  callbackUrl,
  mode,
}: MenuPickerModalProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    if (mode === "intercepted") {
      router.back();
      return;
    }

    router.push(callbackUrl ?? "/menu");
  }, [callbackUrl, mode, router]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeButtonRef.current?.focus();

    return () => {
      previousFocus?.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[rgba(98,96,96,0.6)] backdrop-blur-[2px] md:items-center md:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-picker-title"
        tabIndex={-1}
        className="relative flex h-[98vh] max-h-[98vh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl md:h-auto md:max-h-[95vh] md:rounded-2xl min-[1280px]:max-w-[880px]"
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={close}
          aria-label="Close Window"
          className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-lg bg-[rgba(245,241,239,0.8)] text-brand transition-colors hover:bg-surface"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>

        {children}
      </div>
    </div>
  );
}
