"use client";

import { useSignupModal } from "@/src/features/signup/hooks/useSignupModal";

type Props = {
  className?: string;
  children: React.ReactNode;
  onBeforeOpen?: () => void;
};

export function SignupTrigger({ className, children, onBeforeOpen }: Props) {
  const { openModal } = useSignupModal();

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onBeforeOpen?.();
        openModal();
        if (window.location.pathname !== "/signup") {
          window.history.pushState({ signupModal: true }, "", "/signup");
        }
      }}
    >
      {children}
    </button>
  );
}
