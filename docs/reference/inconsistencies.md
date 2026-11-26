# Storefront inconsistency audit

This audit compares the local storefront with the live Crunchicks site using
Chrome captures at `1920x900`, `1024x768`, and `390x844`. It covers customer
storefront routes only. Findings are evidence from the captures and source
inspection, not claims about backend behavior.

## Severity

- **P0:** shared shell or blocking mismatch that makes the storefront feel
  unlike the reference across most routes.
- **P1:** major route-level mismatch or missing interaction.
- **P2:** secondary polish, content, or completeness mismatch.

## Evidence

| Evidence | Reference | Local |
|---|---|---|
| Homepage desktop | `screenshots/reference/home-desktop-1920x900.png` | `screenshots/local/home-desktop-1920x900.png` |
| Homepage tablet | `screenshots/reference/home-tablet-1024x768.png` | `screenshots/local/home-tablet-1024x768.png` |
| Homepage mobile | `screenshots/reference/home-mobile-390x844.png` | `screenshots/local/home-mobile-390x844.png` |
| Menu desktop | `screenshots/reference/menu-desktop-1920x900.png` | `screenshots/local/menu-desktop-1920x900.png` |
| Menu tablet | `screenshots/reference/menu-tablet-1024x768.png` | `screenshots/local/menu-tablet-1024x768.png` |
| Menu mobile | `screenshots/reference/menu-mobile-390x844.png` | `screenshots/local/menu-mobile-390x844.png` |

The captures are viewport screenshots, not full-page exports. Use them for
above-the-fold parity and supplement with route snapshots when implementing
below-the-fold sections.

## Inconsistency matrix

| ID | Severity | Area/routes | Reference behavior | Current behavior | Implementation target |
|---|---|---|---|---|---|
| SHELL-01 | P0 | All storefront routes | Branded Chicken Sans typography, Crunchicks wordmark, iconography, and photographic food imagery are visible immediately. | Shared shell and storefront cards now use stronger branded typography, icon treatment, and original responsive food illustrations; licensed photography/font remains unavailable. | Replace original illustrations with licensed/original production assets through the same asset contracts when approved. |
| SHELL-02 | P0 | Header/sidebar/footer | Header is a compact branded bar; sidebar contains the full utility/legal destination set; footer is extensive and grouped. | Header, hamburger sidebar, and footer now follow the reference hierarchy more closely; some external/legal destinations remain route stubs. | Complete missing destination routes and refine exact reference copy after content approval. |
| SHELL-03 | P1 | Mobile storefront | Reference mobile uses a compact header and fixed bottom navigation with clear icon/label states. | Mobile header and bottom navigation now have explicit icon/label treatment, safe bottom spacing, and compact proportions. | Validate remaining page-specific image ratios and active-route styling on every mobile route. |
| HOME-01 | P0 | `/` | Full-width carousel uses campaign photography, strong slide composition, pickup/delivery CTAs, controls, and branded pagination. | Carousel now has responsive split composition, original food illustration art, stronger controls, and matching CTA hierarchy. | Replace illustration art with approved campaign imagery. |
| HOME-02 | P1 | `/` | Crowd favorites are photographic product cards followed by promotional story cards with varied campaign imagery. | Product and promotion cards now use image-led responsive cards and reference-like spacing. | Replace illustration art with approved product/campaign imagery and verify below-the-fold crop details. |
| HOME-03 | P1 | `/` | Privacy dialog is a branded, content-rich consent surface that appears without destroying the page layout. | Privacy notice now uses a reference-style dialog with "Cookies Settings", "Accept All", close action, and responsive placement; consent behavior remains simulated. | Replace copy when approved consent content is available; do not add real consent processing. |
| MENU-01 | P0 | `/menu` | Location banner, promotional content, category imagery, and product content are visible in a long, image-led menu landing page. | Menu landing now includes the location banner, scrollable promotional rail with desktop controls, and image-led category grid/list. | Replace illustration art with approved campaign assets. |
| MENU-02 | P1 | `/menu/section/*` | One route renders the entire menu as grouped sections with a sticky category navigator, in-page scrolling, scroll-spy, and `?sectionId` URL sync. | Section pages now render all categories with a sticky desktop sidebar, sticky mobile tabs, `120px` section offsets, scroll-spy, deep links, and `?sectionId` URL sync. | Keep the behavior aligned with [`../features/menu/frontend/section-browsing.md`](../features/menu/frontend/section-browsing.md); connect CMS-driven section order and exact reference thresholds when data is available. |
| MENU-03 | P1 | `/menu/picker/*`, `/menu/bundle/*` | Picker is a route-backed modal over the current menu page with a dimmed/blurred background, callback URL, and scroll restoration; bundle is a separate builder. | Picker now opens as an intercepted route-backed modal over the menu with a standalone fallback, dim/blur, callback URL, scroll lock, focus trap, and close/restore behavior. Option groups remain unmodeled; bundle is still minimal. | Keep [`../features/menu/frontend/product-modal.md`](../features/menu/frontend/product-modal.md) aligned; add option groups, real availability, and a richer bundle builder when data is supplied. |
| LOC-01 | P1 | `/store-locator`, menu location prompt | Reference location flow is a branded dialog/page with pickup/delivery switch, search, near-me, and restaurant-result states. | Location finder now uses a dialog composition with pickup/delivery switch, search, mock near-me notice, result rows, selected state, empty state, and callback continuation. | Replace mock distance/hours and near-me notice with provider data when available. |
| OFFERS-01 | P1 | `/offers` | Offers are image-first promotional cards with tags stacked over the artwork, location-dependent ordering CTAs, and branded campaign treatment. | Offers now use image-first cards with stacked teal tags, `8px` card radius, `4px` CTA radius, price labels, "Pick Up" callbacks, a sign-up banner, a promo-code modal, and responsive grid stacking. | Apply future assets and location pricing through the existing data contracts in [`../features/offers/frontend/visual-refinements.md`](../features/offers/frontend/visual-refinements.md); replace illustration art with approved campaign imagery. |
| REWARDS-01 | P1 | `/rewards` | Rewards is a branded acquisition/benefits page with a tall full-bleed campaign hero (`700px`–`800px` desktop), sign-up CTA, and FAQ/content sections. | Rewards has a cream subnav, a `794px` full-bleed gradient/illustration hero at `lg`, freebie cards, "$1 = 10 Points" section, earning steps, redemption tiers, FAQ, and the simulated auth boundary. | Keep [`../features/rewards/frontend/hero-banner.md`](../features/rewards/frontend/hero-banner.md) aligned; replace illustration art with approved campaign imagery and connect real loyalty services later. |
| CART-01 | P1 | `/cart` | Reference ordering surfaces use branded product imagery, fulfillment context, and strong checkout/order CTAs. | Cart now has image-backed rows, a sign-in banner, pickup/delivery context, totals hierarchy, delivery fee, empty state, and checkout preview. | Add restaurant/address selection and a future checkout contract. |
| PICKER-01 | P0 | `/menu/picker/*` | Picker is a full customization surface with required meal/side/drink groups, radio modifiers, preparation/flavor groups, recommended add-ons, quantity, validation, add success, and bag edit mode. | Local picker now renders typed mock option groups, additional documented product variants, data-driven meal-size title/price/calories/groups, validation, quantity CTA, add/edit drafts, and callback navigation. | Keep [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md) and [`option-groups.md`](../features/order-customization/frontend/option-groups.md) aligned; add other product families when reference data is supplied. |
| BAG-01 | P0 | `/bag` | Bag is a pre-checkout page with pickup details, mini map, time chips, customized line item, totals error, recommendations, signup, and payment methods. | Local `/bag` now renders the focused shell, all documented sections, customized lines, disabled payment controls, totals error, mock map, and edit round trip. | Keep [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md) and [`checkout-sections.md`](../features/bag/frontend/checkout-sections.md) aligned; replace mock store/time data and original art when data/assets are available. |
| PICKER-02 | P2 | `/menu/picker/*` | No `Check Price and Availability` CTA was observed in the inspected full customizers; availability appears only in informational copy. | Local implementation also has no availability CTA. | Preserve the observed absence until a separate reference state verifies it; do not invent the action. |
| BAG-02 | P2 | `/bag` | Signup benefits are numbered with specific copy; `Order with` is a disabled control; PayPal is an icon-only disabled button; pickup times/hours are data-driven. | Local signup benefits, disabled `Order with` control, icon-only PayPal button, and mock data-driven pickup context now match the audited presentation while keeping payments disabled. | Continue replacing mock store/time data with approved service data; do not enable checkout. |
| REWARDS-02 | P1 | `/rewards` | Hero entrance animation, mobile freebies carousel, fixed-orange sticky points stack with scale/dim progression, and tabbed FAQ panels. | Local rewards now has reduced-motion-safe entrance motion, a mobile freebies carousel, the layered sticky points stack, and tabbed FAQ panels. | Keep [`../reference/animations.md`](../reference/animations.md) and [`../features/rewards/frontend/sections-and-animations.md`](../features/rewards/frontend/sections-and-animations.md) aligned; replace the custom CSS implementation if an approved Motion Brew component is found. |
| LOC-02 | P0 | `/store-locator` | Locator has a MapKit-style canvas, map pins, geocoder suggestions, nearby result cards, and mobile List View toggle. | Local finder has a dialog and mock result rows but no map canvas, map pins, geocoder suggestions, or List View toggle. | Implement [`../features/store-locator/frontend/README.md`](../features/store-locator/frontend/README.md) and [`map-and-results.md`](../features/store-locator/frontend/map-and-results.md) with a provider-agnostic map placeholder. |
| FOOTER-01 | P1 | All storefront routes | Footer includes careers, franchise, investor relations, trademarks, accessibility, offer/rewards terms, delivery terms, sitemap, locations, social links, disclaimer, and copyright. | Footer now includes grouped order, company, support, and legal navigation plus social links, disclaimer, and copyright. | Complete remaining external destinations and approved legal copy. |
| RESP-01 | P1 | Tablet `1024x768` | Reference tablet retains desktop-like shell/content density while adapting grids and controls. | Menu, offers, rewards, and cart now preserve desktop-density layouts at `1024x768` with 4-column categories, 2-column offers, and split hero/cart compositions. | Continue validating remaining routes and below-the-fold density. |
| RESP-02 | P1 | Mobile `390x844` | Reference mobile uses stacked campaign content, compact controls, image cards, and fixed bottom navigation. | Menu, offers, rewards, cart, and location finder now use mobile-specific stacking, horizontal promo browsing, full-width category rows, compact cards, and fixed bottom navigation. | Continue validating picker scroll depth and bottom-safe spacing on every route. |
| CONTENT-01 | P2 | Supporting pages | Reference-linked supporting pages have branded content and complete legal/support copy. | Several local pages explicitly describe themselves as placeholder route composition. | Keep route coverage, but replace placeholder copy when approved source content is available. |

## Implementation order

1. Shared asset/theme adapter and shell (`SHELL-*`, `FOOTER-01`).
2. Homepage and menu visual hierarchy (`HOME-*`, `MENU-*`).
3. Core ordering flows: product customization, bag, and map-based locator
   (`PICKER-01`, `BAG-01`, `LOC-02`), followed by offers/rewards/cart state work
   (`LOC-01`, `OFFERS-01`, `REWARDS-01`, `CART-01`).
4. Tablet/mobile component variants (`RESP-*`).
5. Supporting-page content completeness (`CONTENT-01`).

## Confidence and limitations

- **Observed:** route structures, visible shell, navigation, carousel controls,
  location controls, mobile bottom navigation, placeholder usage, and the
  screenshot comparisons above.
- **Inferred:** exact breakpoint thresholds, some asset crop rules, and the
  production data model.
- **Unknown:** real ordering, payment, authentication, restaurant inventory,
  geolocation results, and protected asset licensing. These remain outside the
  frontend-only audit.

