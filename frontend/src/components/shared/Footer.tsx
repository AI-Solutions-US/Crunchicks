import Link from "next/link";
import { BrandMark } from "./BrandMark";

const footerGroups = [
  {
    title: "Order",
    links: [
      { href: "/menu", label: "Menu" },
      { href: "/offers", label: "Offers" },
      { href: "/rewards", label: "Rewards" },
      { href: "/gift-cards", label: "Gift Cards" },
      { href: "/store-locator", label: "Find a Restaurant" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/our-story", label: "Our Story" },
      { href: "/company", label: "Company" },
      { href: "/foundation", label: "Foundation" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/faq", label: "FAQs" },
      { href: "/support", label: "Support" },
      { href: "/nutritional-information", label: "Nutrition & Allergen" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms-of-service", label: "Terms of Service" },
      { href: "/privacy-policy", label: "Privacy Policy" },
    ],
  },
];

const socialLinks = [
  { label: "Facebook", short: "f" },
  { label: "Instagram", short: "◎" },
  { label: "YouTube", short: "▶" },
  { label: "X", short: "𝕏" },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface pb-24 md:pb-0">
      <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-10 md:px-8 md:pt-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(220px,0.8fr)_2.8fr]">
          <div>
            <Link href="/" aria-label="Crunchicks Home">
              <BrandMark />
            </Link>
            <p className="mt-4 max-w-xs text-pretty text-sm leading-6 text-secondary">
              Find a restaurant, browse its menu, and start an order.
            </p>
            <div className="mt-5 flex gap-4" aria-label="Social links">
              {socialLinks.map((social) => (
                <span
                  key={social.label}
                  aria-label={social.label}
                  role="img"
                  className="text-sm font-bold text-secondary"
                >
                  {social.short}
                </span>
              ))}
            </div>
          </div>

          <nav
            className="grid grid-cols-2 gap-8 sm:grid-cols-4"
            aria-label="Footer navigation"
          >
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h2 className="text-sm font-bold text-primary">{group.title}</h2>
                <div className="mt-4 grid gap-2.5">
                  {group.links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="text-sm text-secondary transition-colors hover:text-brand-action"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 border-t border-border pt-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-primary">
              <Link href="/terms-of-service" className="hover:text-brand-action">
                Terms of Service
              </Link>
              <Link href="/privacy-policy" className="hover:text-brand-action">
                Privacy Policy
              </Link>
            </div>
            <p className="text-xs text-secondary">
              © 2026 Crunchicks Restaurant Platform Reconstruction
            </p>
          </div>
          <p className="mt-5 max-w-5xl text-[11px] leading-5 text-secondary">
            Product availability, prices, participation, delivery areas and
            charges may vary by restaurant. Offers and rewards are subject to
            applicable terms. This is a frontend reconstruction and does not
            process payments or real orders.
          </p>
        </div>
      </div>
    </footer>
  );
}

