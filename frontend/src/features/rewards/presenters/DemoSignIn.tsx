"use client";

import { Icon } from "@/src/components/shared/Icon";
import { Button } from "@/src/components/ui/Button";
import type { RewardsAccount } from "../types/rewards.types";

/** The demo's greeting, or its buttons that open the simulated sign-in. */
export function DemoHeroActions({
  account,
  onOpenSignIn,
  onSignOut,
}: {
  account: RewardsAccount;
  onOpenSignIn: () => void;
  onSignOut: () => void;
}) {
  return account.signedIn ? (
    <div
      className="rewards-animate-cta mt-6 flex flex-wrap items-center gap-4"
      style={{ animationDelay: "200ms" }}
    >
      <div className="rounded-lg bg-brand-dark px-5 py-3">
        <p className="text-3xl font-bold leading-none">{account.points}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.1em] text-white">
          points
        </p>
      </div>
      <p className="text-sm text-white">
        Welcome, <span className="font-bold">{account.name}</span>
      </p>
      <button
        type="button"
        onClick={onSignOut}
        className="text-sm font-bold underline underline-offset-4"
      >
        Sign out
      </button>
    </div>
  ) : (
    <div
      className="rewards-animate-cta mt-8 flex flex-wrap items-center gap-4"
      style={{ animationDelay: "200ms" }}
    >
      <button
        type="button"
        onClick={onOpenSignIn}
        className="inline-flex min-h-12 items-center rounded-full bg-white px-8 text-sm font-bold text-brand transition-colors hover:bg-cream"
      >
        Sign Up
      </button>
      <button
        type="button"
        onClick={onOpenSignIn}
        className="text-sm font-bold text-white underline underline-offset-4"
      >
        Already have an account? Sign in
      </button>
    </div>
  );
}

/** Creates no account: nothing here reaches a server. */
export function DemoSignInDialog({ onCloseSignIn, onSignIn }: { onCloseSignIn: () => void; onSignIn: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-4"
      role="presentation"
      onClick={onCloseSignIn}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-in-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-brand px-5 py-4 text-white">
          <p className="font-script text-3xl leading-none">Rewards</p>
          <button
            type="button"
            onClick={onCloseSignIn}
            className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15"
            aria-label="Close sign in dialog"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-6">
          <h2 id="sign-in-title" className="text-2xl font-bold text-primary">
            Join Crunchicks Rewards
          </h2>
          <p className="mt-2 text-sm leading-6 text-secondary">
            Rewards are not open yet, so no account is created here.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-primary">
            <li className="flex items-center gap-2">
              <Icon name="check" className="h-4 w-4 text-success" />
              Earn points on eligible orders
            </li>
            <li className="flex items-center gap-2">
              <Icon name="check" className="h-4 w-4 text-success" />
              Unlock free menu favorites
            </li>
            <li className="flex items-center gap-2">
              <Icon name="check" className="h-4 w-4 text-success" />
              Get member-only offers
            </li>
          </ul>
          <div className="mt-6 flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={onCloseSignIn}>
              Cancel
            </Button>
            <Button className="flex-1" onClick={onSignIn}>
              Continue as guest
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
