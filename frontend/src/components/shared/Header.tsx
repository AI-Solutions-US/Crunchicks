import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "./BrandMark";
import { HeaderNav } from "./HeaderNav";
import { Icon } from "./Icon";
import { Sidebar } from "./Sidebar";
import { AccountLink } from "@/src/features/account/components/AccountLink";
import { SignupTrigger } from "@/src/features/signup/components/SignupTrigger";

export function Header() {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border/70 bg-white md:h-24">
      <div className="relative mx-auto flex h-full max-w-[1920px] items-center justify-between px-4 md:px-6">
        <div className="flex h-full items-center gap-4 md:gap-6">
          <Sidebar />
          <Suspense
            fallback={
              <div
                className="hidden h-5 w-52 md:block"
                aria-hidden="true"
              />
            }
          >
            <HeaderNav />
          </Suspense>
        </div>

        <Link
          href="/"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          aria-label="Crunchicks Home"
        >
          <BrandMark />
        </Link>

        <div className="ml-auto flex items-center gap-2 md:gap-3">
          <Link
            href="/rewards"
            className="hidden font-script text-[26px] leading-none text-brand-action transition-opacity hover:opacity-80 lg:block"
          >
            Rewards
          </Link>
          <AccountLink className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-[13px] font-bold text-primary transition-colors hover:border-brand-action hover:text-brand-action md:px-5 md:text-sm">
            <SignupTrigger className="inline-flex min-h-11 items-center rounded-full border border-border px-3.5 text-[13px] font-bold text-primary transition-colors hover:border-brand-action hover:text-brand-action md:px-5 md:text-sm">
              Sign Up
            </SignupTrigger>
          </AccountLink>
          <Link
            href="/bag"

            className="hidden min-h-11 items-center gap-2 rounded-full bg-brand-action px-4 text-sm font-bold text-white transition-colors hover:bg-brand-action-dark md:inline-flex"
            aria-label="View shopping bag"
          >
            <Icon name="bag" className="h-4 w-4" />
            Bag
          </Link>
        </div>
      </div>
    </header>
  );
}

