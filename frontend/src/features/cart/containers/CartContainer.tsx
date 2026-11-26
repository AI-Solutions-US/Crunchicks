"use client";

import { useSharedCart } from "../hooks/useCart";
import { CartPresenter } from "../presenters/CartPresenter";

export function CartContainer() {
  const cart = useSharedCart();
  return <CartPresenter items={cart.items} fulfillmentMode={cart.fulfillmentMode} totals={cart.totals} onFulfillmentChange={cart.setFulfillmentMode} onQuantityChange={cart.setQuantity} />;
}
