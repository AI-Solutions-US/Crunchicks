"use client";

import type { AccountAccessMode } from "@/src/features/account/components/AccountAccessForm";
import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";

type Props = {
  mode?: AccountAccessMode;
  className?: string;
  children: React.ReactNode;
  onBeforeOpen?: () => void;
};

export function SignupTrigger({ mode = "create", className, children, onBeforeOpen }: Props) {
  const { openModal } = useSignupModal();

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onBeforeOpen?.();
        openModal(mode);
        if (window.location.pathname !== "/signup") {
          window.history.pushState({ signupModal: true }, "", "/signup");
        }
      }}
    >
      {children}
    </button>
  );
}
