# Components

## Global

### Header navigation
- **Observed:** desktop text navigation and mobile menu control.
- **Desktop links:** Menu, Restaurants, Offers, and Catering.
- **Shared controls:** Crunchicks home logo, Sign Up, and shopping bag.
- **Mobile behavior:** compact header plus fixed bottom tab navigation.

### Mobile bottom navigation
- **Observed items:** Home, Offers, Menu, Rewards, Bag.
- **Behavior:** selected tab is represented with an active state.

### Footer
- **Observed:** extensive link groups for menu, FAQs, support, company, legal, nutrition, careers, franchise, investor relations, accessibility, terms, locations, and delivery.
- **Additional elements:** legal disclaimer text and social links.
- **Local gap:** the current footer exposes a reduced subset and needs the complete grouped inventory.

### Location prompt
- **Observed:** appears in menu context as "Choose a Location".
- **Behavior:** opens a Find a Location modal/dialog.
- **Variants:** pickup and delivery selector.

### Shopping bag
- **Observed:** header/bottom-navigation bag entry point.
- **State:** no populated cart interaction was completed.

### Cookie privacy dialog
- **Observed:** blocks or covers the initial homepage until accepted/closed.
- **Controls:** Cookies Settings, Accept All, and Close.
- **Local gap:** the local notice has simplified copy, controls, and placement.

## Page-specific

### Homepage promotional carousel
- **Observed:** 3 slides, previous/next controls, pagination, and pause control.
- **Slide actions:** route to offers or menu picker pages.

### Crowd-favorites product card
- **Observed:** image plus product name.
- **Verified examples:** 3Pc Signature Chicken, 3Pc Tenders, Chicken Wrap, Classic Chicken Sandwich.
- **Local gap:** product media is a blank placeholder rather than a responsive image.

### Promotional story card
- **Observed:** image or graphic, heading, description, and action button.
- **Examples:** Cajun Turkey/Learn More, Honey Chicken Biscuit/Try It Now, Crunchicks Foundation/Learn More.
- **Out-of-scope example:** catering promotional card.
- **Local gap:** story cards use simplified text and geometric placeholders.

### Menu category card
- **Observed:** image/graphic and category label.
- **Examples:** Limited Time Items, Sandwiches, Build Your Own Bundle, Signature Chicken, Tenders, Wraps, Wings, Seafood, Family Meals, Sides & Sweets, Faves, Drinks, Kids Meals, Sauces.
- **Behavior:** category card navigates to a menu section or bundle/picker route.
- **Local gap:** category cards have placeholder circles and do not reproduce the image-led reference treatment.

### Menu product link/card
- **Observed:** repeated heading and product image pattern.
- **Example:** Classic Chicken Sandwich and variations in the sandwich category.
- **Behavior:** the whole card is an anchor to `/menu/picker/<id>` with a
  `callbackUrl` back to the current section.
- **Measurements:** approximately `398x156px`, two columns, `16px` grid gaps
  at `1920x900`.
- **Radius/shadow:** not separately measured; visually similar to the offer
  card treatment (`12px` radius, subtle shadow). Treat as an approximation.
- **Hover:** no shadow/transform change observed on the card itself.
- **Local gap:** product cards use empty media blocks and a reduced metadata
  hierarchy.

### Menu section navigator
- **Observed (desktop):** sticky left rail with `Full Menu` link and one row
  per category.
- **Behavior:** clicking a row scrolls to the matching section on the same
  page; the page contains every category; scroll-spy updates the active row and
  the `?sectionId` query.
- **Measurements:** row `250x44px`, radius `8px`, gap `8px`; icon about
  `53x40px` with `4px` radius; active/hover surface `#f5f1ef`.
- **Observed (mobile):** horizontal scrollable tab row with a `3px` brand
  orange underline on the active tab; no sidebar.
- **Local implementation:** the sidebar scrolls within the full-menu page, all
  categories are rendered, scroll-spy updates the active row and `?sectionId`,
  and the mobile tab bar is sticky. Selected rows use `bg-primary text-white`
  per the designer’s deeper-selected-state instruction.

### Menu product modal
- **Observed:** route-backed `role="dialog"` over the menu page, with the menu
  still mounted behind a grey scrim and blur.
- **Backdrop:** `rgba(98,96,96,0.6)` plus approximately `blur(2px)` on the
  background.
- **Geometry:** desktop card approximately `50vw` capped near `880px`,
  max-height about `90vh`, radius `16px`; mobile full-width bottom sheet with
  `16px 16px 0 0` corners.
- **Close:** `36x36px` top-right button, light neutral background, radius
  `12px`, Material `close` icon, `aria-label="Close Window"`.
- **Footer:** a `Start Order`-style CTA was observed in an earlier compact
  product modal. `Check Price & Availability` was noted there as a possible
  secondary CTA, but it was **not** observed in the inspected full customizers;
  do not generalize it. The designer requests a `24px` CTA gap.
- **Behavior:** Escape and the close button dismiss; backdrop click does not;
  closing restores the callback URL and scroll position.
- **Local implementation:** the route-backed modal opens over the menu page on
  soft navigation, with a standalone fallback for direct visits. The primary
  CTA remains `Add to bag` at `48px`, and the `1440`/`1920` heights are
  content-driven rather than fixed to the reference heights.

### Offer card
- **Observed:** category label, offer title, and location-dependent availability.
- **Behavior:** links to store-locator with an offers callback.
- **Measurements:** `267x232px`, radius `12px`, inferred `16px` padding,
  `12px` grid gaps at `1440x900`; title `14px/18px` bold; `Pick Up` CTA
  `44x24px`, dark `#1f1f1f`, radius `4px`.
- **Badge:** `WELCOME DEAL` is teal `#01847E`, white `12px` bold text,
  `2px 8px` padding, `0 0 5px` radius, flush top-left, overlaying the top of
  the artwork area.
- **Local implementation:** the card is image-first with tags stacked over the
  artwork, `--offer-teal` for tag backgrounds, `8px` card radius, and `4px` CTA
  radius. Local cards are taller than the reference capture because mock copy
  wraps more.

### Rewards hero banner
- **Observed:** full-bleed orange campaign hero below the rewards sub-nav,
  with script `Rewards` lockup, large headline, supporting line, white pill
  `Sign Up`, decorative rings, and a food/people collage.
- **Height:** about `794px` visible at `1920x900`, continuing below the fold.
- **Local implementation:** the hero uses `lg:min-h-[794px]` and the observed
  headline/support copy; it starts below the taller local rewards sub-nav and
  uses original illustration/gradient artwork.

### Rewards freebies presentation
- **Observed desktop:** a single-column vertical stack inside a `1100px`
  container; cards `Cinnamon Apple Pie`, `Small Drink`, and `Regular Side` show
  `FREE`. No scroll reveal was observed.
- **Observed mobile:** the stack is replaced by a three-slide carousel with
  previous/next buttons and `Show slide N of 3` indicators.
- **Detail:** [`../features/rewards/frontend/sections-and-animations.md`](../features/rewards/frontend/sections-and-animations.md).

### Rewards sticky points stack
- **Observed:** fixed orange background with staggered sticky cards, scale-down
  and brightness dimming for earlier cards, and sticky left copy.
- **Desktop:** card tops `150px`, `165px`, `180px`, `195px`; width `400px`.
- **Mobile:** card tops `131px`, `139px`, `148px`, `157px`, `9px`; about `90%`
  width and `12px` radius.
- **Detail:** [`../reference/animations.md`](../reference/animations.md).

### Rewards FAQ tabs
- **Observed:** tabs `General`, `Earning`, `Point Balances`, `Redemptions`.
- **Behavior:** tab activation swaps visible accordion panels; accordion
  animation was not confirmed.

### Product customization option groups
- **Observed variants:** image-led meal cards, compact radio modifiers,
  horizontal side/drink rails, preparation/flavor groups, and recommended add-on
  cards.
- **Dynamic behavior:** meal selection can change product title, price, calories,
  and which groups are visible.
- **Exact copy:** [`../features/order-customization/frontend/option-groups.md`](../features/order-customization/frontend/option-groups.md).

### Location search dialog
- **Observed fields/actions:** search box, search button, Near me control.
- **States:** loading nearby locations and finding nearest restaurants.
- **Additional observed surface:** MapKit-style canvas (`mk-map-view`,
  `canvas.syrup-canvas`) with Google Maps-style result cards; see
  [`../features/store-locator/frontend/map-and-results.md`](../features/store-locator/frontend/map-and-results.md).

### Product customization modal
- **Observed:** scrollable image-led modal with meal cards, radio modifier,
  horizontal side/drink rails, recommended add-ons, nutrition accordion, and
  sticky quantity/CTA footer.
- **States:** incomplete selections validation, add success toast, and bag edit
  mode (`Update` CTA).
- **Component spec:**
  [`../features/order-customization/frontend/README.md`](../features/order-customization/frontend/README.md).

### Bag / pre-checkout page
- **Observed:** focused checkout shell with pickup details, mini map, restaurant
  card, pickup time chips, customized line item with quantity/Edit, totals error
  state, recommended rail, optional signup, and payment methods.
- **Component spec:**
  [`../features/bag/frontend/README.md`](../features/bag/frontend/README.md).

