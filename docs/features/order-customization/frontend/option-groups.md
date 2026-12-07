# Product Customization Option Groups

Observed on the user-provided product:
`/menu/picker/4c708ef0-a467-44e7-b6ac-44e361602b90?callbackUrl=...`
after selecting `358 7th Ave, New York, NY 10001`.

This document lists the exact observed group copy so the frontend agent does
not need to rediscover it. Treat labels as reference content, not approved local
copy for a different brand.

## Product header

- Title: `Honey Chicken Biscuit with Bacon and Cheese Combo`
- Price: `$11.19`
- Calories: `1,000 - 2,410 Cal`
- Hero image alt: `Honey Chicken Biscuit`
- Description title: `Bacon and Cheese Honey Chicken Biscuit`
- Description: `Popeyes famous juicy chicken breast, marinated in Louisiana seasonings and coated in our crunchy southern breading, served on a warm buttermilk biscuit with honey sauce packets on the side`

## Group 1 — Choose Your Meal

Layout: three image-led cards in a row. Desktop cards align at `x=312`, `598`,
`884` with width `244`; option images are `88x70` / `71x70` / `71x70`.

| Option | Subtitle | Image alt |
|---|---|---|
| `A La Carte` | `Sandwich Only` | `Product A La Carte` |
| `Regular Combo` | `1 Regular Side & 1 Regular Drink` | `Product Regular Combo` |
| `Large Combo` | `2 Regular Sides & 1 Large Drink` | `Product Large Combo` |

## Group 2 — Customize

Layout: two radio cards.

- Heading: `Customize`
- Subheading: `Honey`
- Options: `Yes`, `No`
- Radiogroup aria-label: `stepper-modifier-selections`
- Desktop radio boxes: `404x36` each; group `816x44`.

## Group 3 — Choose Your Side

Helper: `Make it a family side for $3.00`.

Layout: horizontal rail of image-led cards. Desktop option cards start at
`x=308`; each visible card body is about `156px` wide. Mobile image size is
`110x80`.

| Option | Calories | Delta |
|---|---:|---:|
| `Cajun Fries` | `270 Cal` | — |
| `Red Beans & Rice` | `260 Cal` | — |
| `Mashed Potatoes with Cajun Gravy` | `110 Cal` | — |
| `Coleslaw` | `160 Cal` | — |
| `Homestyle Mac & Cheese` | `280 Cal` | `+$0.50` |

## Group 4 — Choose Your Drink

Helper: `Make it large for $1.50`.

Layout: horizontal rail of image-led cards. `Customize` appears inline on the
`Sprite` card in the observed capture, indicating a per-option link/button.

| Option | Calories | Delta |
|---|---:|---:|
| `Chilled Pineapple Premium Lemonade` | `420 Cal` | `+$1.70` |
| `Frozen Pineapple Premium Lemonade` | `550 Cal` | `+$1.70` |
| `Pineapple Sweet Tea` | `220 Cal` | — |
| `Pineapple Unsweet Tea` | `80 Cal` | — |
| `Coca-Cola` | `270 Cal` | — |
| `Sprite` | `260 Cal` | — |
| `Cane Sweeeet Iced Tea` | `180 Cal` | — |
| `Dr Pepper` | `260 Cal` | — |
| `Fanta Strawberry` | `300 Cal` | — |
| `Minute Maid Lemonade` | `270 Cal` | — |
| `Diet Coke` | `0 Cal` | — |
| `Hi-C® Flashin’ Fruit Punch` | `330 Cal` | — |

## Group 5 — Recommended for You

Layout: horizontal rail of compact add-on cards with plus buttons. Each plus
button has an aria-label such as `Add one Family Homestyle Mac & Cheese to your
bag?`.

| Add-on | Calories | Delta |
|---|---:|---:|
| `Family Homestyle Mac & Cheese` | `850 Cal` | `+$7.99` |
| `Large Diet Coke` | `0 Cal` | `+$5.29` |
| `Small Coca-Cola®` | `200 Cal` | `+$2.49` |
| `3 Jalapeño Peppers` | `5 Cal` | `+$1.19` |
| `Family Cajun Fries` | `740 Cal` | `+$6.99` |
| `Cinnamon Apple Pie` | `280 Cal` | `+$1.99` |

## Information sections

- `Nutrition and Allergen Information` with a right chevron; appears to be an
  accordion/link.
- `Additional Information` copy:
  - `Product availability, prices, offers and discounts may vary from in-restaurant. Popeyes printed coupons not valid on online orders.`
  - `2,000 calories a day is used for general nutrition advice, but calorie needs vary.`
  - `For additional nutrition or allergen information, click here.`
  - Sodium and added-sugar warning text follows.

## Required-selection error

Observed after clicking `Add to Bag` with incomplete side/drink selections:

- `Wait! You're missing items`
- `Please complete your selections before adding to bag.`
- `Okay`

After selecting `Product Regular Cajun Fries` and `Product Regular Coca-Cola`,
the add succeeded and navigated to the encoded callback URL.

## Additional products inspected

These captures confirm that the modal structure is reusable but group labels,
default price/calories, and even the product title can change with meal size.
Treat the copy below as observed Popeyes reference content, not approved local
copy for another brand.

### `Classic Chicken Sandwich Combo`

Product id: `a99dfd5a-01ce-478c-a265-0105a0afece2`.

- Title: `Classic Chicken Sandwich Combo`
- Price: `$9.99`
- Calories: `602 - 2,326 Cal`
- Heading set: `Choose Your Meal`, `Customize`, `Choose Your Side`,
  `Choose Your Drink`, `Recommended for You`.
- Description: `A juicy chicken breast fillet marinated in Popeyes seasonings,
  hand battered and breaded in our buttermilk system, fried until golden brown.
  Sandwiched between two buttery toasted brioche buns, topped with our barrel
  cured pickle slices, classic mayo, and your choice of one of our signature
  spreads.`

`Choose Your Meal` options:

| Option | Subtitle |
|---|---|
| `A La Carte` | `Sandwich Only` |
| `Regular Combo` | `1 Regular Side & 1 Regular Drink` |
| `Large Combo` | `2 Regular Sides & 1 Large Drink` |

`Customize` options:

- `Pickle` — `1 Cal`: `No`, `Light`, `Regular`, `Extra`.
- `Mayo` — `206 Cal`: `No`, `Light`, `Regular`, `Extra`.
- `Bacon` — `0 Cal`.
- `Cheese` — `0 Cal`.

Side and drink groups reuse the family-side helper `Make it a family side for
$3.00` and large-drink helper `Make it large for $1.50`. Side options match the
honey-biscuit product above. Drink deltas include `+$1.70` for chilled and
frozen pineapple premium lemonade; all other observed drinks have no delta.

### `Classic Wrap`

Product id: `0980c43a-57da-4fc7-a31b-302c23e4bb44`.

Initial state:

- Title: `Classic Wrap`
- Price: `$3.99`
- Calories: `480 - 697 Cal`
- `Choose Your Meal`: `A la Carte / Entrée Only`, `Regular Combo — 1 Regular
  Side & 1 Small Drink`, `Large Combo — 2 Regular Sides, 1 Large Drink`.
- `Choose Your Tender Preparation`: `Classic`, `Blackened`.
- `Choose Your Wrap Flavor`: `Mayo`, `Spicy`.
- `Customize`:
  - `Pickle` — `1 Cal`: `No`, `Regular`.
  - `Cheese` — `55 Cal`: `No`, `Yes`.
  - `Shredded Lettuce`: `No`, `Regular`.
  - `Mayo` — `154 Cal`: `No`, `Regular`, `Light`, `Extra`.
  - `Bacon` — `0 Cal`: `No`, `Yes`.

Observed meal-size state changes:

| Selection | Title | Price | Calories | Added groups |
|---|---|---:|---:|---|
| `Regular Combo` | `Classic Wrap Combo` | `$7.99` | `590 - 2,217 Cal` | `Choose Your Side`, `Choose Your Drink` |
| `Large Combo` | `Classic Wrap Large Combo` | `$9.99` | `700 - 3,067 Cal` | `Choose Your Sides` (plural, two selectors), large `Choose Your Drink` |

The large-combo side group uses `Regular` side options such as Cajun Fries,
Mashed Potatoes with Cajun Gravy, Red Beans & Rice, Coleslaw, and Homestyle Mac &
Cheese (`+$0.50`). The family-side helper copy was not present in that state.
The large drink group includes options such as Large Coca-Cola (`540 Cal`),
Large Cane Sweeeet Iced Tea (`360 Cal`), Large Diet Coke (`0 Cal`), Large Sprite
(`520 Cal`), and Large Dr Pepper (`530 Cal`).

Screenshot: `screenshots/reference/picker-wrap-large-combo-desktop-1440x900.png`.

### `Classic Bacon & Cheese Chicken Sandwich Combo`

Product id: `07331596-b193-4153-bd92-55c2575d1cf1`.

- Title: `Classic Bacon & Cheese Chicken Sandwich Combo`
- Price: `$15.79`
- Calories: `940 - 2,453 Cal`
- Heading set: `Choose Your Meal`, `Choose Your Sandwich Preparation`,
  `Customize`, `Choose Your Side`, `Choose Your Drink`, `Recommended for You`,
  `Bacon & Cheese Chicken Sandwich`, `Nutrition and Allergen Information`,
  `Additional Information`.
- `Choose Your Meal`: same three cards as the other combos — `A La Carte`
  (`Sandwich Only`), `Regular Combo` (`1 Regular Side & 1 Regular Drink`),
  `Large Combo` (`2 Regular Sides & 1 Large Drink`).
- `Choose Your Sandwich Preparation`: `Classic`, `Spicy`, `Honey BBQ`.
- `Customize`: `Pickle` (`1 Cal`) and `Mayo` (`206 Cal`), each with `No`,
  `Light`, `Regular`, `Extra`.
- `Choose Your Side`: same five side options and helpers as the honey-biscuit
  combo.
- `Choose Your Drink`: same twelve drink options and deltas as the
  honey-biscuit combo.
- Description title/body: `Bacon & Cheese Chicken Sandwich` — `A juicy chicken
  breast fillet marinated in Popeyes seasonings, hand battered and breaded in
  our buttermilk system, fried until golden brown. Sandwiched between two
  buttery toasted brioche buns, topped with our barrel cured pickle slices,
  classic mayo, Havarti cheese and bacon.`
- Recommended add-ons: `Wild Honey Mustard` (`110 Cal`, `+$0.50`), `Strawberry
  Unsweet Tea` (`40 Cal`, `+$4.69`), `Frozen Premium Lemonade` (`430 Cal`,
  `+$4.69`), `3 Jalapeño Peppers` (`5 Cal`, `+$1.19`), `Classic Chicken
  Sandwich` (`284 Cal`, `+$5.99`), `Spicy Chicken Sandwich` (`696 Cal`,
  `+$5.99`).

Screenshot: `screenshots/reference/picker-bacon-cheese-desktop-1440x900.png`.

## Availability action — observed absence

No `Check Price and Availability` or similar availability CTA was observed on
these full customization surfaces. A DOM check on the inspected dialog returned
`bodyHasCheckPrice:false` and `dialogHasCheckPrice:false`. The word
`availability` appears only in `Additional Information`:

`Product availability, prices, offers and discounts may vary from in-restaurant.
Popeyes printed coupons not valid on online orders.`

Do not invent an availability action for these screens. Earlier modal notes that
mention a `Check Price & Availability` footer CTA describe a different product
modal state and should not be generalized to the full customizer.
