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

        <p className="pr-7 text-[12px] leading-[1.45] text-primary md:pr-8 md:text-[13px] md:leading-5">
          We use cookies and similar technologies to facilitate administration
          and navigation of our App and website, to better understand and
          improve our services, to determine and improve the advertising shown
          to you on our App and website or elsewhere, and to provide you with a
          customized online experience, including by providing you with
          personalized content and ads that are more relevant to you. Learn more
          about this in our{" "}
          <Link href="/privacy-policy" className="font-bold underline">
            Privacy Policy
          </Link>
          . Click “Accept All” or exit the banner to consent to the use of all
          cookies and similar technologies for these purposes, or select
          “Cookies Settings” to customize your choices.
        </p>
        <p className="mt-2 text-[12px] leading-[1.45] text-primary md:text-[13px] md:leading-5">
          By accessing or continuing to use our site, you agree to our{" "}
          <Link href="/terms-of-service" className="font-bold underline">
            Terms of Service
          </Link>{" "}
          and our{" "}
          <Link href="/privacy-policy" className="font-bold underline">
            Privacy Policy
          </Link>
          , which may impact certain important rights.
        </p>

        <div className="mt-4 flex flex-col gap-2 md:flex-row md:justify-end">
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-brand bg-white px-6 text-sm font-bold text-brand transition-colors hover:bg-cream md:min-w-[190px]"
          >
            Cookies Settings
          </button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-brand bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-dark md:min-w-[150px]"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
