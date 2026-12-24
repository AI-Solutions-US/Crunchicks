"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const desktopLinks = [
  { href: "/menu", label: "Menu" },
  { href: "/store-locator", label: "Restaurants" },
  { href: "/offers", label: "Offers" },
];

export function HeaderNav() {
  const pathname = usePathname();

  return (
    <nav
      className="hidden h-full items-center gap-5 md:flex lg:gap-7"
      aria-label="Main navigation"
    >
      {desktopLinks.map((link) => {
        const isActive =
          pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`relative flex h-full items-center text-[15px] font-bold text-primary transition-colors hover:text-brand-action ${
              isActive ? "text-brand-action" : ""
            }`}
          >
            {link.label}
            {isActive && (
              <span
                className="absolute inset-x-0 bottom-3 h-[3px] rounded-full bg-brand-action md:bottom-4"
                aria-hidden="true"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
