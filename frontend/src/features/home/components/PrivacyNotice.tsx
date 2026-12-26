"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/src/components/shared/Icon";

export function PrivacyNotice() {
  const [visible, setVisible] = useState(true);
  const noticeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!visible) return;

    const notice = noticeRef.current;
    if (!notice) return;

    const root = document.documentElement;
    const body = document.body;

    const updateOffset = () => {
      const rect = notice.getBoundingClientRect();
      const bottomGap = Math.max(0, window.innerHeight - rect.bottom);
      root.style.setProperty(
        "--privacy-notice-offset",
        `${Math.ceil(rect.height + bottomGap + 16)}px`,
      );
    };

    const handleFocus = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || notice.contains(target)) return;

      window.requestAnimationFrame(() => {
        const targetRect = target.getBoundingClientRect();
        const noticeRect = notice.getBoundingClientRect();
        const covered =
          targetRect.right > noticeRect.left &&
          targetRect.left < noticeRect.right &&
          targetRect.bottom > noticeRect.top &&
          targetRect.top < noticeRect.bottom;
        if (covered) {
          window.scrollBy({ top: Math.ceil(targetRect.bottom - noticeRect.top + 16) });
        }
      });
    };

    updateOffset();
    body.classList.add("privacy-notice-open");

    const observer = new ResizeObserver(updateOffset);
    observer.observe(notice);
    window.addEventListener("resize", updateOffset);
    document.addEventListener("focusin", handleFocus);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateOffset);
      document.removeEventListener("focusin", handleFocus);
      body.classList.remove("privacy-notice-open");
      root.style.removeProperty("--privacy-notice-offset");
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <aside
      ref={noticeRef}
      className="fixed inset-x-0 bottom-16 z-40 border-t border-primary bg-white shadow-[0_-8px_30px_rgba(0,0,0,.18)] md:bottom-5 md:left-1/2 md:right-auto md:w-[min(880px,calc(100vw-32px))] md:-translate-x-1/2 md:rounded-md md:border"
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
          <p className="text-pretty text-[13px] leading-5 text-primary">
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
