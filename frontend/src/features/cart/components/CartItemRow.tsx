"use client";

import { DishPicture } from "@/src/components/shared/DishPicture";
import { Icon } from "@/src/components/shared/Icon";
import type { CartItem } from "../types/cart.types";

type CartItemRowProps = {
  item: CartItem;
  onQuantityChange: (quantity: number) => void;
};

export function CartItemRow({ item, onQuantityChange }: CartItemRowProps) {
  return (
    <li className="flex gap-4 border-b border-border py-5 last:border-b-0">
      <DishPicture
        photo={item.photo}
        sizes="9rem"
        variant={item.art}
        className="h-24 w-24 shrink-0 rounded-xl bg-surface-soft"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold text-primary">{item.name}</h2>
        <p className="mt-1 text-sm leading-5 text-secondary">{item.description}</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div
            className="flex items-center gap-1"
            aria-label={`Quantity for ${item.name}`}
          >
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white text-primary transition-colors hover:border-brand hover:text-brand"
              aria-label={`Remove one ${item.name}`}
              onClick={() => onQuantityChange(item.quantity - 1)}
            >
              <Icon name="minus" className="h-4 w-4" />
            </button>
            <span className="min-w-7 text-center text-sm font-bold">{item.quantity}</span>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white text-primary transition-colors hover:border-brand hover:text-brand"
              aria-label={`Add one ${item.name}`}
              onClick={() => onQuantityChange(item.quantity + 1)}
            >
              <Icon name="plus" className="h-4 w-4" />
            </button>
          </div>
          <span className="font-bold text-primary">
            ${(item.unitPrice * item.quantity).toFixed(2)}
          </span>
        </div>
      </div>
    </li>
  );
}
