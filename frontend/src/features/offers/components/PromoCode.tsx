"use client";

import { useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Icon } from "@/src/components/shared/Icon";
import { Input } from "@/src/components/ui/Input";
import { useOfferCode } from "../hooks/useOfferCode";

export function PromoCode() {
  const offerCode = useOfferCode();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="text-sm font-bold text-primary underline decoration-1 underline-offset-4 transition-colors hover:text-brand"
      >
        Have a Promo Code?
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/45 px-4"
          role="presentation"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="promo-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="promo-title" className="text-xl font-bold text-primary">
                Enter a promo code
              </h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-primary hover:bg-surface"
                aria-label="Close promo code dialog"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-5 text-secondary">
              Apply an offer code to a future mock order. No real order or
              payment is created.
            </p>
            <div className="mt-5">
              <label htmlFor="promo-code" className="text-sm font-bold text-primary">
                Promo code
              </label>
              <div className="mt-2 flex gap-2">
                <Input
                  id="promo-code"
                  value={offerCode.code}
                  onChange={(event) => offerCode.setCode(event.target.value)}
                  placeholder="Enter promo code"
                />
                <Button onClick={offerCode.applyCode}>Apply</Button>
              </div>
              {offerCode.message && (
                <p className="mt-3 text-sm text-secondary" role="status">
                  {offerCode.message}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
