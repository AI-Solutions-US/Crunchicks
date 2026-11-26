"use client";

import { useState } from "react";

export function useOfferCode() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");

  function applyCode() {
    setMessage(
      code.trim()
        ? "Promo code entered. Validate availability after selecting a location."
        : "Enter a promo code.",
    );
  }

  return { code, setCode, message, applyCode };
}
