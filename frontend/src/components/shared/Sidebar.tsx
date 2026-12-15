"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";
import { AccountLink } from "@/src/features/account/components/AccountLink";
import { SignupTrigger } from "@/src/features/signup/components/SignupTrigger";

const primaryLinks = [
  { href: "/store-locator", label: "Find a Restaurant", icon: "location" as const },
  { href: "/support", label: "Support", icon: "check" as const },
];

const utilityLinks = [
  { href: "/gift-cards", label: "Gift Cards", icon: "star" as const },
  { href: "/foundation", label: "Foundation", icon: "heart" as const },
  { href: "/menu", label: "Order Online", icon: "bag" as const },
];

const legalLinks = [
  { href: "/terms-of-service", label: "Legal Terms & Policies" },
  { href: "/company", label: "We’re Hiring" },
  { href: "/nutritional-information", label: "Nutrition & Allergen" },
  { href: "/foundation", label: "Foundation" },
  { href: "/store-locator", label: "All Locations" },
];

export function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        className="-ml-2 inline-flex h-11 w-11 flex-col items-center justify-center gap-[5px] rounded-full text-primary transition-colors hover:bg-surface"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
      >
        <span className="h-[2px] w-5 rounded-full bg-current" aria-hidden="true" />
        <span className="h-[2px] w-5 rounded-full bg-current" aria-hidden="true" />
        <span className="h-[2px] w-5 rounded-full bg-current" aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/45"
          role="presentation"
          onClick={() => setIsOpen(false)}
        >
          <aside
            className="h-full w-[min(380px,calc(100vw-32px))] overflow-y-auto bg-white px-5 py-5 shadow-2xl"
            aria-label="Navigation menu"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <BrandMark />
              <button
                type="button"
                className="grid h-10 w-10 place-items-center rounded-full text-primary transition-colors hover:bg-surface"
                aria-label="Close navigation menu"
                onClick={() => setIsOpen(false)}
              >
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-7 rounded-2xl bg-cream p-5 text-center">
              <Link
                href="/rewards"
                className="font-script text-[34px] leading-none text-brand"
                onClick={() => setIsOpen(false)}
              >
                Rewards
              </Link>
              <p className="mx-auto mt-3 max-w-xs text-sm font-bold leading-5 text-primary">
                More chicken, less spending. Start earning rewards today!
              </p>
              <div className="mt-4 grid gap-2">
                <AccountLink
                  className="flex min-h-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-white"
                  onNavigate={() => setIsOpen(false)}
                >
                  <SignupTrigger
                    mode="login"
                    className="flex min-h-11 items-center justify-center rounded-full border border-brand bg-white text-sm font-bold text-brand"
                    onBeforeOpen={() => setIsOpen(false)}
                  >
                    Log In
                  </SignupTrigger>
                  <SignupTrigger
                    className="flex min-h-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-white"
                    onBeforeOpen={() => setIsOpen(false)}
                  >
                    Sign Up
                  </SignupTrigger>
                </AccountLink>
              </div>
            </div>

            <nav className="mt-5 grid gap-1" aria-label="Sidebar links">
              {primaryLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="flex min-h-12 items-center gap-3 rounded-lg px-2 text-base font-bold text-primary transition-colors hover:bg-surface"
                  onClick={() => setIsOpen(false)}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-brand/10 text-brand">
                    <Icon name={link.icon} className="h-4 w-4" />
                  </span>
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl bg-surface p-4">
              {utilityLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="flex items-center gap-3 text-sm font-bold text-primary transition-colors hover:text-brand"
                  onClick={() => setIsOpen(false)}
                >
                  <Icon name={link.icon} className="h-4 w-4 text-brand" />
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="mt-5 text-xs font-bold leading-6 text-primary">
              {legalLinks.map((link, index) => (
                <span key={link.label}>
                  <Link
                    href={link.href}
                    className="underline decoration-brand/40 underline-offset-2 transition-colors hover:text-brand"
                    onClick={() => setIsOpen(false)}
                  >
                    {link.label}
                  </Link>
                  {index < legalLinks.length - 1 && <span className="mx-1 text-brand/50">|</span>}
                </span>
              ))}
            </div>

            <p className="mt-5 text-[11px] leading-4 text-secondary">
              Product availability, prices, offers and discounts may vary by
              restaurant. This frontend preview does not process orders or
              collect payment details.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}

