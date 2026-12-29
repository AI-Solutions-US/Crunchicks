# Cart frontend

This documents the mock UI. With API data the bag is kept in the browser, survives a
reload, and is priced by the backend; see
[orders](../../checkout/backend/orders.md). Cart rules are in
[`../backend/README.md`](../backend/README.md); checkout and payment are in
[`../../checkout/backend/README.md`](../../checkout/backend/README.md).

The `/cart` route connects the async-compatible mock cart service to
`useCart`. `CartProvider` shares local cart state between product pickers and
the bag, while the hook owns item quantities and pickup or delivery selection.

The reference-aligned `/bag` composition is documented separately in
[`../../bag/frontend/README.md`](../../bag/frontend/README.md). Keep reusing this cart
state rather than creating a second store.

## Components

- `CartPresenter`: sign-in banner, fulfillment controls, item rows, order
  summary, empty state, and checkout preview.
- `CartItemRow`: product art, quantity controls, and line total.
- `AddToBagButton`: adds the picker item to the shared cart and shows an
  "Added to your bag" confirmation with a bag link.

## Interactions

- Quantity changes update the subtotal, tax, delivery fee, and total.
- Switching to delivery adds the mock delivery fee.
- Removing all items shows the empty-bag state with a menu link.
- Checkout remains a frontend preview and performs no payment or order
  action.

## Known Limitations

With mock data, cart state is in memory and resets on a full reload, and checkout
does nothing.
