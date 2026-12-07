# Bag Page Sections

Reference: `https://www.popeyes.com/bag`, Chrome `1440x900` and `390x844`, with
one customized combo line item in the bag.

Use this as the source of truth for section order and copy. Keep local branding
separate from observed Popeyes copy.

Section order is stable, but vertical positions, pickup time chips, store hours,
and some signup copy changed between captures. Treat those as data-driven rather
than fixed layout constants. A fresh `1440x900` capture recorded `Your Bag` at
`y=916`, `Recommended for You` at `y=1357`, and `Select Payment Method` at
`y=1685`; earlier captures recorded different positions. See
[`README.md`](./README.md#reference-vs-local-differences--latest-audit).

## Section order

1. Bag header: close/cancel `X`, `Pick Up Order`.
2. Rewards sign-in strip: `Already have an account?`, `Earn points towards your
   next meal.`, `Sign In`.
3. `Pick Up Details`
   - Warning icon and `Have you chosen the right location?`
   - `You appear to be in a different time zone than this restaurant.`
   - Mini map, `1088x200` desktop.
   - Restaurant heading and address, currently closed/open status, order-ahead
     hours.
   - `Change Restaurant`
   - `NYC Restaurant Health Ratings` external link.
4. `Pick Up Time`
   - `This restaurant opens today at 07:00 AM EST.`
   - `Order ahead and choose your pickup day and time.`
   - `Later`, `Choose day and time.`, `Choose`, and time chips.
5. `Your Bag`
   - Line item thumbnail, title, customization summary, line price.
   - `Edit`, quantity decrement/increment.
   - Totals error state.
   - `Include Utensils?`, `Straws, Napkin, Fork`.
   - `Add Condiments`, `Return to Menu`.
6. `Recommended for You`
   - Horizontal add-on cards with plus buttons.
7. `Optional Signup`
   - Four benefit lines, email input, legal copy.
8. `Select Payment Method`
   - Payment buttons and totals error repeat.

## Exact observed copy

- `Something Went Wrong`
- `Unable to retrieve taxes and totals from this restaurant at this time.`
- `By placing an order, you agree to the Privacy Policy, Mobile Order and
  Payment Terms, and Terms of Service.`
- `By entering an email and placing an order, you also agree to create an
  account and to the Rewards Terms.`
- `No changes to the order can be made after placing your order.`

## Recommended add-ons observed

- `Small Dr Pepper®` — `190 Cal`, `+$2.49`
- `2 Cinnamon Apple Pies` — `652 Cal`, `+$2.58`
- `Strawberry Cream Cheese Pie` — `300 Cal`, `+$2.49`
- `Small Fanta® Strawberry` — `220 Cal`, `+$2.49`
- `Chilled Premium Lemonade` — `300 Cal`, `+$4.69`
- `Regular Unsweet Tea` — `0 Cal`, `+$3.09`

## Layout notes

- Desktop section headings use `28px` height; section gutters are `16px`
  inside the `1088px` content column.
- Item thumbnail is `48x31` at `x=192 y=888`.
- Email input is `1056x42` at `x=192 y=1368`.
- Payment buttons are full-width `1088px`; heights are `40`, `40`, `40`, and
  `36` pixels respectively.
- Mobile collapses the same sections to a `358px` column and stacks all cards.
