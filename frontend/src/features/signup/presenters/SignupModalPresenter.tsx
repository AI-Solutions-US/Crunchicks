"use client";

import { useEffect, type ReactNode } from "react";
import { Button } from "@/src/components/ui/Button";
import { Input } from "@/src/components/ui/Input";
import { Icon } from "@/src/components/shared/Icon";

type Props = {
  isModalOpen: boolean;
  isEmailForm: boolean;
  email: string;
  onEmailChange: (email: string) => void;
  onClose: () => void;
  onSubmit: (email: string) => void;
  onContinueApple: () => void;
  onContinueGoogle: () => void;
  onShowEmailForm: () => void;
  onHideEmailForm: () => void;
  /** API mode: the real account form, instead of the demo options. */
  accountForm?: ReactNode;
};

export function SignupModalPresenter({
  isModalOpen,
  isEmailForm,
  email,
  onEmailChange,
  onClose,
  onSubmit,
  onContinueApple,
  onContinueGoogle,
  onShowEmailForm,
  onHideEmailForm,
  accountForm,
}: Props) {
  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, onClose]);

  if (!isModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-up-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-brand px-5 py-4 text-white">
          <p className="font-script text-3xl leading-none">Sign Up / Log In</p>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15"
            aria-label="Close sign up dialog"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div className="px-6 py-6">
          <h2 id="sign-up-title" className="text-2xl font-bold text-primary">
            Sign Up / Log In
          </h2>

          {accountForm ? (
            accountForm
          ) : isEmailForm ? (
            <form
              className="mt-6"
              onSubmit={(event) => {
                event.preventDefault();
                onSubmit(email);
              }}
            >
              <Input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                required
                aria-label="Email Address"
              />
              <div className="mt-4 flex gap-3">
                <Button type="button" variant="secondary" onClick={onHideEmailForm}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Sign Up / Log In
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-6 grid gap-3">
              <Button
                type="button"
                variant="secondary"
                className="w-full justify-center"
                onClick={onContinueApple}
              >
                Continue with Apple
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full justify-center"
                onClick={onContinueGoogle}
              >
                Continue with Google
              </Button>

              <div className="flex items-center gap-3 pt-1 text-sm text-secondary">
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
                <span>OR</span>
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </div>

              <button
                type="button"
                onClick={onShowEmailForm}
                className="flex items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-bold text-primary transition-colors hover:bg-surface"
              >
                <Icon name="check" className="h-4 w-4 text-success" />
                Sign up with email
              </button>
            </div>
          )}

          <div className="mt-6">
            <Button type="button" variant="ghost" className="w-full" onClick={onClose}>
              Continue as guest
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
