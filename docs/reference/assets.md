# Asset Inventory

## Brand assets

- Crunchicks wordmark/logo in the header.
- Crunchicks promotional food photography.
- Social icons in the footer.

## Fonts

- `Chicken Sans` Regular
- `Chicken Sans` Bold
- Preloaded files:
  - `/assets/assets/fonts/ChickenSans-Regular.4e37e4a183198a6bf3fac54a348ca38a.otf`
  - `/assets/assets/fonts/ChickenSans-Bold.c3d986acfa2866e3aaa203561ecd3e5a.otf`
- Material Icons and Material Community Icons subsets are loaded.

## Icons

- Material icons for menu and UI controls.
- Pickup and delivery icons.
- Shopping bag, location, carousel, and footer social icons.
- Implementation direction: use Google Material Symbols (inline SVG paths in
  the shared `Icon` component, or the official font). The reference loads
  Material Icons/Material Community Icons subsets; do not copy those licensed
  font files. See
  [`../features/foundation/frontend/ui-refinements.md`](../features/foundation/frontend/ui-refinements.md).

## Food and product imagery

- Homepage carousel and promotional campaign images.
- Crowd-favorite product images.
- Menu category thumbnails.
- Individual menu product images.
- Reference capture evidence is stored under `screenshots/reference/` with
  desktop, tablet, and mobile homepage/menu examples, plus the single-page menu
  sections, anchored sidebar, product modal (desktop/mobile/direct), offer badge
  overlay, and rewards hero captures.
- The local app currently has no equivalent food-image inventory under
  `frontend/public`; its storefront media is rendered as placeholders.

## Ordering-flow images and maps

- Product customization uses licensed product photography and campaign variants:
  `Honey Chicken Biscuit`, `Product A La Carte`, `Product Regular Combo`,
  `Product Large Combo`, side/drink thumbnails, and recommended add-on thumbs.
- Locator and bag use a MapKit-style canvas (`mk-map-view`,
  `canvas.syrup-canvas`) with pin annotations. The reference also uses Google
  Maps-style result cards. Do not copy those tiles or scripts.
- New captures for these flows are in `screenshots/reference/` with
  `popeyes-picker-*`, `popeyes-bag-*`, and `popeyes-store-locator-*` prefixes.
- Asset/component specs:
  [`../features/order-customization/frontend/option-groups.md`](../features/order-customization/frontend/option-groups.md),
  [`../features/bag/frontend/checkout-sections.md`](../features/bag/frontend/checkout-sections.md),
  [`../features/store-locator/frontend/map-and-results.md`](../features/store-locator/frontend/map-and-results.md).

## Licensing

- Assets are inventory observations only.
- Do not copy or reuse protected branded assets without permission.
- Use original or explicitly licensed replacement assets in the reconstructed project.
- The frontend agent should add an asset manifest and licensing/source notes
  before replacing the current placeholders.

