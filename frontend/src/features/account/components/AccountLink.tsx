"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAccount } from "../hooks/useAccount";

type Props = {
  className: string;
  onNavigate?: () => void;
  /** Shown to guests. */
  children: ReactNode;
};

/** A link to the account for signed-in customers, or `children` for guests. */
export function AccountLink({ className, onNavigate, children }: Props) {
  const { customer } = useAccount();
  if (!customer) return children;
  return (
    <Link href="/account" className={className} onClick={onNavigate}>
      Account
    </Link>
  );
}
