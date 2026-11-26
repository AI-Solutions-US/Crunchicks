"use client";

import { useState } from "react";
import { useSharedCart } from "@/src/features/cart/hooks/useCart";
import { useSelectedLocation } from "@/src/features/restaurants/hooks/useSelectedLocation";

export function useBag() {
  const { items, removeItem, setQuantity } = useSharedCart();
  const { selectedStore } = useSelectedLocation();
  const [pickupTime, setPickupTime] = useState("08:30");
  const [includeUtensils, setIncludeUtensils] = useState(false);
  const [email, setEmail] = useState("");
  const [addOnQuantities, setAddOnQuantities] = useState<Record<string, number>>({});

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  function addAddOn(addOnId: string) {
    setAddOnQuantities((current) => ({
      ...current,
      [addOnId]: (current[addOnId] ?? 0) + 1,
    }));
  }

  return {
    addAddOn,
    addOnQuantities,
    email,
    includeUtensils,
    lines: items,
    pickupTime,
    removeItem,
    selectedStore,
    setEmail,
    setIncludeUtensils,
    setPickupTime,
    setQuantity,
    subtotal,
  };
}
