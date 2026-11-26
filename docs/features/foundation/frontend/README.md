# Foundation Frontend

## Scope

The foundation provides the shared storefront shell used by all features.

## Related documents

- [`ui-refinements.md`](./ui-refinements.md): hover/selected states, Google
  Material icon migration, radius scale, and stacked-button spacing

## Components

- `Header`: hamburger trigger, desktop Menu/Restaurants/Offers navigation,
  centered original text wordmark, rewards link, sign-up link, and bag entry.
- `HeaderNav`: active-route desktop navigation. It uses `usePathname` and is
  wrapped in `Suspense` inside `Header`.
- `BrandMark`: original text-based "Crunchicks" wordmark.
  It does not reuse licensed logo artwork.
- `Sidebar`: responsive navigation drawer with rewards, account, restaurant,
  support, utility, and legal links.
- `MobileNavigation`: fixed mobile navigation for Home, Offers, Menu,
  Rewards, and Bag, with active-route styling.
- `LocationBanner`: reusable teal location prompt with a restaurant link.
- `Footer`: shared supporting and legal navigation.
- `Icon`: shared inline SVG icon set using filled Google Material Symbols
  paths. The original API (`name`, `className`, `strokeWidth`) is unchanged;
  `strokeWidth` is accepted for compatibility but unused by filled paths.
  See [`ui-refinements.md`](./ui-refinements.md).
- `Button`: primary, secondary, and ghost variants.
- `Input`: accessible text input with shared border and focus styles.
- `Card`: generic bordered content surface.

## Styling

Tailwind CSS 4 uses semantic CSS variables for brand, teal, cream, surface,
text, border, success, and error colors. Current values approximate colors
observed in the reference captures and remain provisional. The offers work also
added `--offer-teal` (`#01847E`) for stacked offer tags.

The shell uses `Trebuchet MS` for body copy and `Segoe Script` for the
"Rewards" script accent. Licensed brand fonts are not used.

## Server and Client Boundaries

`Header` remains a Server Component. `HeaderNav`, `Sidebar`, and
`MobileNavigation` are small Client Components because they use pathname or
drawer state. Pathname consumers are wrapped in `Suspense` so prerendering
dynamic routes is not blocked.

## Routes

The root layout applies the shared header, footer, cart provider, and mobile
navigation to all routes.

## Verification

Verify:

- Root route loads
- Desktop navigation is visible and marks the active route
- Mobile bottom navigation is visible and marks the active route
- Focus styles are keyboard-visible
- Sidebar opens from the hamburger control and closes from its close button,
  backdrop, or Escape key
- Header and mobile navigation appear on dynamic routes
- Footer does not overlap mobile navigation
- `lint` and `build` pass


