"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/src/components/shared/Icon";

export function PrivacyNotice() {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <aside
      className="fixed inset-x-0 bottom-16 z-40 border-t border-[#1f1f1f] bg-white shadow-[0_-8px_30px_rgba(0,0,0,.18)] md:bottom-5 md:left-1/2 md:right-auto md:w-[min(880px,calc(100vw-32px))] md:-translate-x-1/2 md:rounded-md md:border"
      role="dialog"
      aria-label="Privacy notice"
      aria-modal="false"
    >
      <div className="relative px-4 py-4 md:px-6 md:py-5">
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-primary transition-colors hover:bg-surface md:right-4 md:top-4"
          aria-label="Close privacy notice"
        >
          <Icon name="close" className="h-4 w-4" strokeWidth={2.4} />
        </button>

        <div className="flex flex-col gap-4 pr-7 md:flex-row md:items-center md:justify-between md:pr-10">
          <p className="text-[13px] leading-5 text-primary">
            We use cookies to keep you logged in and remember your restaurant. We
            do not use them for advertising. See our{" "}
            <Link href="/privacy-policy" className="font-bold underline">
              Privacy Policy
            </Link>
            .
          </p>
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
          >
            OK
          </button>
        </div>
      </div>
    </aside>
  );
}
