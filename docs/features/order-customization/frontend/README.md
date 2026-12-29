# Order Customization Frontend

## Status

Implemented. The local picker renders option groups from the backend, or from mock
data, validates
required selections, supports add/edit drafts, and navigates via `callbackUrl`.
The sections below remain the observed reference contract.

## Evidence

- Fresh live-site recheck (2026-12-10, Chrome/Playwright): the direct Classic
  Wrap route without a selected store showed the compact information modal
  (`Start Order`, `Check Price & Availability`), not the full customizer.
  `Start Order` navigated to `/store-locator` with the picker route as
  `callbackUrl`. The location search returned no nearby locations in that
  session, so location-specific price and full customization could not be
  revalidated. Existing full-customizer notes below are prior-run observations.
- See [`../../menu/frontend/catalog-research.md`](../../menu/frontend/catalog-research.md)
  for the cross-site evidence boundary and future catalog-model guidance.
- See [`../../menu/backend/README.md`](../../menu/backend/README.md) for the
  target catalog/customization API responsibilities.
- Reference product URL provided by the user:
  `https://www.popeyes.com/menu/picker/4c708ef0-a467-44e7-b6ac-44e361602b90?callbackUrl=%2Fmenu%2Fsection%2Fb6d2ad62-af9c-4dfb-8d6d-5f8b642d8f0e%3Fid%3Db6d2ad62-af9c-4dfb-8d6d-5f8b642d8f0e%26sectionId%3Dc17aefeb-aabe-4c21-ae57-137eb724f565`
- Chrome/Playwright session: `popeyes`, desktop `1440x900`, mobile `390x844`.
- Screenshots:
  - `screenshots/reference/popeyes-picker-desktop-1440x900.png`
  - `screenshots/reference/popeyes-picker-customized-added-desktop-1440x900.png`
  - `screenshots/reference/popeyes-picker-selected-add-bag-desktop-1440x900.png`
  - `screenshots/reference/popeyes-picker-add-success-desktop-1440x900.png`
  - `screenshots/reference/popeyes-picker-mobile-390x844.png`
  - `screenshots/reference/popeyes-menu-section-sandwiches-desktop-1440x900.png`
  - `screenshots/reference/picker-wrap-large-combo-desktop-1440x900.png`
  - `screenshots/reference/picker-bacon-cheese-desktop-1440x900.png`

The exact URL initially rendered an unavailable-selection error in a fresh
browser session. After selecting restaurant `358 7th Ave, New York, NY 10001` in
the locator, the same URL rendered the full customizer. Treat location selection
as a prerequisite for product availability and price data, but do not infer the
backend contract.

## Routes and entry points

| Route | Observed use |
|---|---|
| `/menu/picker/{productId}?callbackUrl=<encoded>` | Full customization surface opened from a menu card. |
| `/menu/picker/{productId}?isEdit=true&isFromCart=true` | Opened from the bag `Edit` action for an existing line item. CTA becomes `Update`. |
| `/menu/picker-{productId}` | Promo-card variant observed on the homepage/menu; direct product route without encoded callback. |
| `/menu/section/{sectionId}` | Source menu page. Product cards link to `/menu/picker/{id}?callbackUrl=...`. |

Observed source product for the user URL: `Bacon and Cheese Honey Chicken
Biscuit`; rendered title: `Honey Chicken Biscuit with Bacon and Cheese Combo`.

## Layout

### Desktop `1440x900`

- Modal surface: `x=280 y=23 w=880 h=855`; radius `16px`.
- Hero image: `x=280 y=23 w=880 h=288`.
- Close button: `36x36` at `x=1118 y=29`, `aria-label="Close Window"`.
- Content gutter: `x=296`, width `848`.
- Product title: `728x42` at `y=311`.
- Price/calorie line: `$11.19 ∙ 1,000 - 2,410 Cal`, `25px` tall at `y=360`.
- Body scroll height: about `2393px`; modal content scrolls internally.
- Sticky footer controls: quantity stepper at `x=480`/`x=537` and CTA
  `376x48` at `x=585 y=814`.

### Mobile `390x844`

- Modal: `x=0 y=17 w=390 h=827`, full-width sheet with rounded top corners.
- Close button: `36x36` at `x=348 y=23`.
- Title: `356x117` at `y=272`.
- Meal option images: about `75x60`, `61x60`, `61x60` at `y=563`.
- Side/drink option images: `110x80`; cards are horizontally scrollable.
- Sticky footer: decrement `32x32`, increment `32x32`, CTA `250x48`.

## Recommended components

- `ProductCustomizationModal`: dialog shell, close button, scroll lock, focus
  handling, internal scrolling, sticky footer.
- `ProductCustomizationContainer`: resolves product by id, holds draft
  selections and quantity, computes displayed price, submits add/update.
- `ProductHero`: full-width product/campaign image.
- `ProductHeading`: title, unit price, calorie range.
- `ModifierGroup`: generic section with heading, helper text, and option cards.
- `SingleSelectOptionCard`: image-led card with selected check state; used for
  meal, side, and drink groups.
- `RadioModifierGroup`: two-option radio group (`Yes`/`No`) with
  `role="radiogroup"` and `role="radio"`.
- `HorizontalOptionRail`: horizontally scrollable cards with hidden scrollbar.
- `RecommendedAddOns`: horizontally scrollable add-on cards with plus buttons.
- `QuantityStepper`: decrement/increment with disabled decrement at `1`.
- `ProductInformation`: description, nutrition/allergen accordion, additional
  information.
- `CustomizationFooter`: quantity stepper + `Add to Bag - ${price}` / `Update -
  ${price}`.

Do not split trivial markup into extra layers. The meaningful state is the draft
customization plus quantity.

## Draft state model

Use a typed draft that can represent all observed modifier kinds:

```ts
type CustomizationDraft = {
  productId: string;
  quantity: number;
  selections: Record<string, string[]>; // groupId -> option ids
  addOns: Record<string, number>; // addOnId -> quantity
  mode: "add" | "edit";
  callbackUrl?: string;
};
```

Option groups should carry `id`, `heading`, `helperText?`, `required`, `min`,
`max`, `layout: "cards" | "radio" | "horizontal-rail"`, and options with
`id`, `label`, `description?`, `calories?`, `priceDelta?`, `imageSrc`, and
`allowQuantity`.

## Interactions observed

- `Choose Your Meal` cards: `A La Carte`, `Regular Combo`, `Large Combo`.
  Selecting a meal card changes the available side/drink groups. The selected
  card shows a filled check icon.
- `Customize` / `Honey`: `Yes` and `No` are `role="radio"` inside a radiogroup
  labeled `stepper-modifier-selections`.
- `Choose Your Side`: helper `Make it a family side for $3.00`; side cards show
  calories and optional `+$0.50`.
- `Choose Your Drink`: helper `Make it large for $1.50`; drinks show calories
  and some show `+$1.70`.
- `Recommended for You`: six add-on cards with plus buttons and price deltas.
- Quantity increment/decrement changes the CTA total. Observed quantity `4`
  changed the CTA from `$11.19` to `$44.76` (`4 × 11.19`).
- Required selections are enforced. When side/drink were incomplete, `Add to
  Bag` showed:
  `Wait! You're missing items` / `Please complete your selections before adding
  to bag.` / `Okay`.
- After all required selections were made and `Add to Bag` was clicked, the
  modal closed/navigated to the `callbackUrl` section route and showed the toast
  `Honey Chicken Biscuit with Bacon and Cheese Combo added to bag.`
- Bag `Edit` opens `/menu/picker/{id}?isEdit=true&isFromCart=true` and the CTA
  reads `Update - $44.76`.

Additional product variants inspected:

- `Classic Chicken Sandwich Combo`
  (`a99dfd5a-01ce-478c-a265-0105a0afece2`) starts at `$9.99` /
  `602 - 2,326 Cal` and adds pickle/mayo/bacon/cheese customization.
- `Classic Wrap` (`0980c43a-57da-4fc7-a31b-302c23e4bb44`) starts at `$3.99` /
  `480 - 697 Cal`. Selecting meal size changed the title, price, calories, and
  visible groups:
  - `Regular Combo` → `Classic Wrap Combo`, `$7.99`, `590 - 2,217 Cal`.
  - `Large Combo` → `Classic Wrap Large Combo`, `$9.99`, `700 - 3,067 Cal`,
    with plural `Choose Your Sides` and two side selectors.
- `Classic Bacon & Cheese Chicken Sandwich Combo`
  (`07331596-b193-4153-bd92-55c2575d1cf1`) uses
  `Choose Your Sandwich Preparation` with `Classic`, `Spicy`, `Honey BBQ`.
- No `Check Price and Availability` CTA was observed in these full customizers.
  The only observed `availability` text is in `Additional Information`; do not
  invent the action.

Exact copy and deltas for these products are in
[`option-groups.md`](./option-groups.md).

Close-by-backdrop and Escape were not verified for this product surface. Do not
assume them.

## Target backend data contract

Do not implement real ordering. Model the UI around async-compatible service
contracts:

```ts
getProductCustomization(productId, locationId): Promise<{
  product: ProductSummary;
  groups: ModifierGroup[];
  recommendedAddOns: AddOn[];
}>;

addConfiguredItem(draft): Promise<{ cartLineId: string }>;
updateConfiguredItem(cartLineId, draft): Promise<void>;
```

`locationId` must be part of the request because the same product id was
unavailable before a store was selected and available afterward. Prices,
calories, and availability are location-dependent.

## Known limitations and uncertainties

- Exact pricing arithmetic for modifier deltas was not fully verified. In the
  observed combo, selecting side/drink did not change the displayed `$11.19`
  unit price; only quantity changed the CTA total.
- The source product id is in the Sandwiches section, but the supplied callback
  had `sectionId` for Limited Time Items. The app still navigated to the
  callback URL after add.
- Exact selected-state colors and check-icon behavior came from DOM classes;
  pixel colors were not sampled for every option.
- Three additional sandwich/wrap customizers were inspected, but other product
  families (wings, bundles, family meals) were not and may use different group
  structures.
- The reference dynamically changes title, price, calories, and visible groups
  when meal size changes on some products. The local mock data now models this
  through `ProductVariant` metadata on meal options.

## Implementation

- Routes:
  - `frontend/app/menu/picker/[productId]/page.tsx` renders the standalone
    customization dialog.
  - `frontend/app/menu/@modal/(.)picker/[productId]/page.tsx` renders the
    intercepted dialog and closes with `router.back()` after submit so the modal
    slot is cleared.
  - Both routes parse `callbackUrl`, `isEdit`, `isFromCart`, and `cartLineId`.
- Components:
  - `MenuPickerModal` remains the shared dialog shell: focus trap, Escape close,
    scroll lock, and `aria-labelledby="menu-picker-title"`.
  - `ProductCustomizationPresenter` renders hero, title, option groups,
    recommended add-ons, selection summary, information accordion, quantity
    stepper, CTA, and validation alertdialog.
  - `ProductCustomizationContainer` coordinates draft submission, bag add/update,
    toast messages, validation, and navigation.
  - `QuantityStepper` is a shared UI control used by the picker and bag.
- Hook: `useProductCustomization` owns `quantity`, `selections`, `addOns`,
  selection toggling, missing-required-group validation, selected labels, and
  `resolvedCustomization.product.price * quantity` total. It resolves the
  selected meal option's `ProductVariant` into the effective title, price,
  calories label, and additional groups before validation and submission.
- Data/services: `mockCustomizations.ts` provides the honey combo, classic
  chicken sandwich combo, classic wrap, and bacon & cheese sandwich combo
  groups/add-ons from `option-groups.md`. `getProductCustomization(productId,
  locationId?)` is async-compatible and aliases all four documented reference
  UUIDs to their local item ids.
- Dynamic wrap behavior is data-driven: no meal selection uses `Classic Wrap`
  at `$3.99`; `Regular Combo` resolves to `Classic Wrap Combo` at `$7.99` with
  one side and drink group; `Large Combo` resolves to `Classic Wrap Large Combo`
  at `$9.99`, two `Choose Your Sides` groups, and large drink options.
- Cart: `addItem` and `updateItem` store the resolved product name/price,
  `customizationLines`, `selections`, and `addOns` on each line so the bag `Edit`
  link can restore the draft.
- Add-on plus buttons increment the draft and show `Added to your bag!`; no
  separate cart line is created.
- Verified with Playwright at `1440x900` and `390x844`: validation dialog,
  required selections, quantity `4` producing `Add to Bag - $44.76`, toast,
  callback navigation, bag edit link, and `Update - $22.38` for quantity `2`.
  The four documented UUID routes and wrap large-combo dynamic groups/validation
  were also checked.
- API mode (`NEXT_PUBLIC_DATA_SOURCE=api`, Phase 1): both picker routes read
  the `crunchicks_restaurant_id` cookie through `loadForSelectedRestaurant` and
  call `getProductCustomization(productId, restaurantId)`, which requests
  `GET /api/v1/restaurants/{id}/menu/products/{productId}` and maps it with
  `mapApiProductCustomization` (`services/menuApiMappers.ts`):
  - Orderable variants = `status: "active"`, `available`, and a price.
  - One orderable variant: its price is the product price and its modifier
    groups are shown directly.
  - Several orderable variants: a required single-select `cards` group
    "Choose an Option" (id `meal`, which the hook already treats as the variant
    selector) whose options show each variant's price; selecting one applies
    that price and its modifier groups via `variant.additionalGroups`.
  - No orderable variant: the picker shows "Not available at this restaurant"
    and a disabled "Currently Unavailable" CTA.
  - Modifier groups: `title` → heading, `minSelect`/`maxSelect`/`required` →
    `min`/`max`/`required`, `presentationHint` `radio` → `radio` layout,
    anything else → `cards`; helper text states optional/choose-up-to limits.
    Options: `priceAdjustment` → `priceDelta`; `defaultSelected` options seed
    the initial draft (`defaultSelections`) for new items.
  - `applyOptionPriceDeltas: true` makes the hook add selected option deltas
    to the unit price, CTA total, and the bag line's `unitPrice`. Mock data
    leaves it unset and keeps the base-price-only arithmetic above.
  - Recommendations have no product-lookup contract, so `recommendedAddOns`
    is empty and the "Recommended for You" section is hidden. Calories are not
    served, so the calories label is omitted.
  - `menu_product_not_found` renders "Item not found"; no selected restaurant
    or `restaurant_not_found` renders "Choose a restaurant to see its menu";
    other API errors reach `app/error.tsx`.
  - The `productAliases` table (reference UUID → fixture ID) is mock-only.
  - The bag stays local (Phase 4): adding an API product stores the resolved
    name, display unit price, selections, and labels like a mock product. Cart
    lines still do not store a restaurant ID, and no server-side configuration
    validation or quote exists yet; displayed totals are not authoritative.
  - Hook changes that also apply to mock data without changing its behavior:
    multi-select groups now stop at `max` (all mock groups have `max: 1`), and
    required-group validation counts only selections that exist in the group as
    currently resolved (so a variant switch cannot satisfy a group with stale
    option IDs). Per-option quantities (`minQuantity`/`maxQuantity`) are not
    supported; each option is selected at most once.
- Product images are licensed Popeyes assets. The local implementation should
  keep original illustrations behind a stable asset contract.
