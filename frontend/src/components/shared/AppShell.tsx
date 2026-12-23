"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MobileNavigation } from "./MobileNavigation";
import { SignupContainer } from "@/src/features/signup/containers/SignupContainer";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<StorefrontShell>{children}</StorefrontShell>}>
      <PathAwareAppShell>{children}</PathAwareAppShell>
    </Suspense>
  );
}

function PathAwareAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/bag") {
    return <CheckoutShell>{children}</CheckoutShell>;
  }

  // Staff tools: no customer navigation, bag, or sign-up.
  if (pathname === "/cms" || pathname.startsWith("/cms/")) {
    return <main className="min-h-screen bg-surface">{children}</main>;
  }

  return <StorefrontShell>{children}</StorefrontShell>;
}

function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="min-h-[calc(100vh-4.5rem)] pb-16 md:pb-0">{children}</main>
      <Footer />
      <Suspense fallback={null}>
        <MobileNavigation />
      </Suspense>
      <Suspense fallback={null}>
        <SignupContainer />
      </Suspense>
    </>
  );
}

function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="min-h-screen bg-white">{children}</main>
      <Suspense fallback={null}>
        <SignupContainer />
      </Suspense>
    </>
  );
}
