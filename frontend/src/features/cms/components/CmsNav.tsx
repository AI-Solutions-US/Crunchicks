"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type CmsNavLink = { href: string; label: string };

export function CmsNav({ links }: { links: CmsNavLink[] }) {
  const pathname = usePathname();

  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto pb-2" aria-label="CMS navigation">
      {links.map(({ href, label }) => {
        const current = href === "/cms" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold ${
              current ? "border-brand bg-brand text-white" : "border-border bg-white text-primary hover:border-brand hover:text-brand"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
