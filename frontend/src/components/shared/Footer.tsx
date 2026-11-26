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
      { href: "/franchise", label: "Franchise" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/faq", label: "FAQs" },
      { href: "/support", label: "Support" },
      { href: "/nutritional-information", label: "Nutrition & Allergen" },
      { href: "/accessibility-statement", label: "Accessibility" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms-of-service", label: "Terms of Service" },
      { href: "/privacy-policy", label: "Privacy Policy" },
      { href: "/delivery-terms", label: "Delivery Terms" },
      { href: "/sitemap", label: "Sitemap" },
    ],
  },
];

const socialLinks = [
  { label: "Facebook", short: "f" },
  { label: "Instagram", short: "â—Ž" },
  { label: "YouTube", short: "â–¶" },
  { label: "X", short: "ð•" },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-[#f5f3f0] pb-24 md:pb-0">
      <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-10 md:px-8 md:pt-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(220px,0.8fr)_2.8fr]">
          <div>
            <Link href="/" aria-label="Crunchicks Home">
              <BrandMark />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-secondary">
              Love that chicken from Crunchicks. Find a restaurant, order your
              favorites, and earn rewards along the way.
            </p>
            <div className="mt-5 flex gap-2" aria-label="Social links">
              {socialLinks.map((social) => (
                <span
                  key={social.label}
                  aria-label={social.label}
                  role="img"
                  className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white text-sm font-bold text-primary"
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
                      className="text-sm text-secondary transition-colors hover:text-brand"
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
              <Link href="/terms-of-service" className="hover:text-brand">
                Terms of Service
              </Link>
              <Link href="/privacy-policy" className="hover:text-brand">
                Privacy Policy
              </Link>
              <Link href="/accessibility-statement" className="hover:text-brand">
                Accessibility
              </Link>
              <Link href="/sitemap" className="hover:text-brand">
                Sitemap
              </Link>
            </div>
            <p className="text-xs text-secondary">
              Â© 2026 Crunchicks Restaurant Platform Reconstruction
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

