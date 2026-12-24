"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const tabs = [
  { href: "/", label: "Home", icon: "home" as const },
  { href: "/offers", label: "Offers", icon: "offers" as const },
  { href: "/menu", label: "Menu", icon: "menu" as const },
  { href: "/rewards", label: "Rewards", icon: "rewards" as const },
  { href: "/bag", label: "Bag", icon: "bag" as const },
];

export function MobileNavigation() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 border-t border-border bg-white shadow-[0_-6px_20px_rgba(0,0,0,.08)] md:hidden"
      aria-label="Mobile navigation"
    >
      {tabs.map((tab) => {
        const isActive =
          tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors hover:text-brand-action ${
              isActive ? "text-brand-action" : "text-primary"
            }`}
          >
            <Icon name={tab.icon} className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.9} />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
