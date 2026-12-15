"use client";

import { useCallback, useEffect, useState } from "react";
import type { AccountAccessMode } from "@/src/features/account/components/AccountAccessForm";
import type {
  SignupAccount,
  SignupModalActions,
  SignupModalState,
} from "../types/signup.types";

const STORAGE_KEY = "Crunchicks_signup_modal_state";

type PersistedSignupState = {
  account?: SignupAccount;
  email?: string;
  isEmailForm?: boolean;
};

const DEFAULT_ACCOUNT: SignupAccount = { name: "", email: "", signedIn: false };

function readPersistedState(): PersistedSignupState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedSignupState;
  } catch {
    return null;
  }
}

type SignupModalContextValue = SignupModalState & SignupModalActions;

import { createContext, useContext, useMemo, type ReactNode } from "react";

const SignupModalContext = createContext<SignupModalContextValue | null>(null);

export function SignupModalProvider({ children }: { children: ReactNode }) {
  const stored = typeof window !== "undefined" ? readPersistedState() : null;

  const [account, setAccount] = useState<SignupAccount>(
    stored?.account?.signedIn ? stored.account : DEFAULT_ACCOUNT,
  );
  const [accessMode, setAccessMode] = useState<AccountAccessMode>("create");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isEmailForm, setIsEmailForm] = useState<boolean>(
    typeof stored?.isEmailForm === "boolean" ? stored.isEmailForm : false,
  );
  const [email, setEmail] = useState<string>(
    typeof stored?.email === "string" ? stored.email : "",
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stateToSave: PersistedSignupState = { account, email, isEmailForm };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage failures.
    }
  }, [account, email, isEmailForm]);

  const openModal = useCallback((mode?: AccountAccessMode) => {
    if (mode) setAccessMode(mode);
    setIsModalOpen(true);
  }, []);
  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setIsEmailForm(false);
    setEmail("");
  }, []);
  const toggleForm = useCallback(() => setIsEmailForm((prev) => !prev), []);

  const handleContinueApple = useCallback(() => {
    setAccount({ name: "Apple Member", email: "", signedIn: true });
    setIsModalOpen(false);
    setIsEmailForm(false);
    setEmail("");
  }, []);

  const handleGoogleSignIn = useCallback(() => {
    setAccount({ name: "Google Member", email: "", signedIn: true });
    setIsModalOpen(false);
    setIsEmailForm(false);
    setEmail("");
  }, []);

  const handleSignUp = useCallback((submittedEmail: string) => {
    const normalizedEmail = submittedEmail.trim();
    setAccount({
      name: normalizedEmail || "Member",
      email: normalizedEmail,
      signedIn: true,
    });
    setIsModalOpen(false);
    setIsEmailForm(false);
    setEmail("");
  }, []);

  const value = useMemo(
    () => ({
      account,
      accessMode,
      setAccessMode,
      isModalOpen,
      isEmailForm,
      email,
      setIsModalOpen,
      setIsEmailForm,
      setEmail,
      openModal,
      closeModal,
      toggleForm,
      handleContinueApple,
      handleGoogleSignIn,
      handleSignUp,
    }),
    [
      accessMode,
      account,
      closeModal,
      email,
      handleContinueApple,
      handleGoogleSignIn,
      handleSignUp,
      isEmailForm,
      isModalOpen,
      openModal,
      toggleForm,
    ],
  );

  return (
    <SignupModalContext.Provider value={value}>
      {children}
    </SignupModalContext.Provider>
  );
}

export function useSignupModal() {
  const ctx = useContext(SignupModalContext);
  if (!ctx) {
    throw new Error("useSignupModal must be used within SignupModalProvider");
  }
  return ctx;
}

export { STORAGE_KEY };

