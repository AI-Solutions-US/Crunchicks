"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { CartItem, CartTotals, FulfillmentMode } from "../types/cart.types";

const taxRate = 0.08;
const deliveryFee = 2.99;

type AddItemInput = Omit<CartItem, "id" | "quantity"> & {
  quantity?: number;
};

type UpdateItemInput = Partial<Omit<CartItem, "id">>;

function createLineId(item: AddItemInput) {
  const key = [
    item.menuItemId,
    JSON.stringify(item.selections ?? {}),
    JSON.stringify(item.addOns ?? {}),
  ].join("|");

  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) | 0;
  }

  return `cart-${item.menuItemId}-${Math.abs(hash).toString(36)}`;
}

export function useCart(initialItems: CartItem[]) {
  const [items, setItems] = useState(initialItems);
  const [fulfillmentMode, setFulfillmentMode] =
    useState<FulfillmentMode>("pickup");

  const totals = useMemo<CartTotals>(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const fee =
      fulfillmentMode === "delivery" && items.length > 0 ? deliveryFee : 0;
    const tax = subtotal * taxRate;

    return {
      subtotal,
      tax,
      deliveryFee: fee,
      total: subtotal + tax + fee,
    };
  }, [fulfillmentMode, items]);

  function setQuantity(itemId: string, quantity: number) {
    setItems((currentItems) =>
      currentItems
        .map((item) => (item.id === itemId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0),
    );
  }

  function addItem(input: AddItemInput) {
    const quantity = input.quantity ?? 1;
    const id = createLineId(input);

    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === id);

      if (existingItem) {
        return currentItems.map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }

      return [
        ...currentItems,
        {
          menuItemId: input.menuItemId,
          name: input.name,
          description: input.description,
          unitPrice: input.unitPrice,
          art: input.art,
          customizationLines: input.customizationLines,
          selections: input.selections,
          addOns: input.addOns,
          id,
          quantity,
        },
      ];
    });
  }

  function updateItem(itemId: string, patch: UpdateItemInput) {
    setItems((currentItems) =>
      currentItems
        .map((item) => (item.id === itemId ? { ...item, ...patch } : item))
        .filter((item) => item.quantity > 0),
    );
  }

  function removeItem(itemId: string) {
    setItems((currentItems) => currentItems.filter((item) => item.id !== itemId));
  }

  return {
    addItem,
    items,
    fulfillmentMode,
    removeItem,
    setFulfillmentMode,
    setQuantity,
    totals,
    updateItem,
  };
}

type CartState = ReturnType<typeof useCart>;
const CartContext = createContext<CartState | null>(null);

export function CartProvider({
  initialItems,
  children,
}: {
  initialItems: CartItem[];
  children: ReactNode;
}) {
  const cart = useCart(initialItems);
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}

export function useSharedCart() {
  const cart = useContext(CartContext);

  if (!cart) {
    throw new Error("useSharedCart must be used within CartProvider");
  }

  return cart;
}
