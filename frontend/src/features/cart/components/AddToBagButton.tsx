"use client";

import Link from "next/link";
import { useState } from "react";
import type { Photo } from "@/src/lib/photo";
import { useSharedCart } from "../hooks/useCart";

type AddToBagButtonProps = {
  item: {
    menuItemId: string;
    name: string;
    description: string;
    unitPrice: number;
    art: string;
    photo?: Photo;
  };
};

export function AddToBagButton({ item }: AddToBagButtonProps) {
  const { addItem } = useSharedCart();
  const [added, setAdded] = useState(false);

  return (
    <div>
      <button
        type="button"
        className="min-h-12 w-full rounded-full bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-dark"
        onClick={() => {
          addItem(item);
          setAdded(true);
        }}
      >
        Add to bag
      </button>
      {added && (
        <p className="mt-3 text-center text-sm text-secondary" role="status">
          Added to your bag.{" "}
          <Link href="/bag" className="font-bold text-brand underline">
            View bag
          </Link>
        </p>
      )}
    </div>
  );
}
