"use client";

import { useEffect, useState } from "react";
import { useAccount } from "@/src/features/account/hooks/useAccount";
import { SignupTrigger } from "@/src/features/signup/components/SignupTrigger";
import { pointsText, pointsToNext } from "../pointsText";
import { getPointsBalance } from "../services/rewardsService";

/** The balance; nothing when it cannot be loaded, because the account page says so. */
function Points({ levels }: { levels: number[] }) {
  const [points, setPoints] = useState<number | null>(null);

  useEffect(() => {
    let current = true;
    getPointsBalance()
      .then((balance) => current && setPoints(balance.points))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);

  if (points === null) return null;
  const missing = pointsToNext(points, levels);
  return (
    <div className="w-fit rounded-lg bg-brand-dark px-5 py-3">
      <p className="text-3xl font-bold leading-none">{pointsText(points)}</p>
      <p className="mt-2 text-sm">
        {missing === null ? "Enough for every reward" : `${pointsText(missing)} to your next reward`}
      </p>
    </div>
  );
}

/** Sign-up for guests, points for customers, and what does not work yet. */
export function LiveHeroActions({ earning, levels }: { earning: boolean; levels: number[] }) {
  const { status, customer } = useAccount();

  return (
    <div className="rewards-animate-cta mt-8 space-y-4" style={{ animationDelay: "200ms" }}>
      {status === "signed-in" ? (
        <>
          <p className="text-lg font-bold">Welcome, {customer.firstName}</p>
          <Points key={customer.id} levels={levels} />
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <SignupTrigger className="inline-flex min-h-12 items-center rounded-full bg-white px-8 text-sm font-bold text-brand transition-colors hover:bg-cream">
            Sign Up
          </SignupTrigger>
          <SignupTrigger mode="login" className="min-h-11 text-sm font-bold text-white underline underline-offset-4">
            Already have an account? Sign in
          </SignupTrigger>
        </div>
      )}
      <p className="max-w-md text-sm leading-6 text-white">
        {earning
          ? "Start collecting points now. You will be able to use them for rewards soon."
          : "Points are coming soon. You cannot earn or use them yet, but here is what you will be able to get."}
      </p>
    </div>
  );
}
