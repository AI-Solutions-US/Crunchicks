"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type CmsNavLink = { href: string; label: string };
export type CmsNavGroup = { title?: string; links: CmsNavLink[] };

/** A list at the side on wide screens, one scrolling row on small ones. */
export function CmsNav({ groups }: { groups: CmsNavGroup[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="CMS navigation"
      className="hide-scrollbar order-3 flex w-full gap-1 overflow-x-auto px-3 pb-2 lg:order-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-6 lg:overflow-y-auto lg:py-2"
    >
      {groups.map((group, index) => (
        <div key={group.title ?? index} className="contents lg:block">
          {group.title ? (
            <p className="hidden px-3 pb-1 text-xs font-medium text-secondary lg:block">{group.title}</p>
          ) : null}
          {group.links.map(({ href, label }) => {
            const current = href === "/cms" ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm lg:min-h-9 ${
                  current ? "bg-border font-bold text-primary" : "font-medium text-secondary hover:bg-border/60 hover:text-primary"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
