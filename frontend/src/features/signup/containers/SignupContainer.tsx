"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AccountAccessForm } from "@/src/features/account/components/AccountAccessForm";
import { getDataSource } from "@/src/lib/api/dataSource";
import { useSignupModal } from "../hooks/useSignupModal";
import { SignupModalPresenter } from "../presenters/SignupModalPresenter";

export function SignupContainer() {
  const router = useRouter();
  const pathname = usePathname();
  const openedByPushState = useRef(false);
  const {
    openModal,
    closeModal,
    isModalOpen,
    isEmailForm,
    email,
    setEmail,
    handleSignUp,
    handleContinueApple,
    handleGoogleSignIn,
    setIsEmailForm,
    accessMode,
    setAccessMode,
  } = useSignupModal();

  useEffect(() => {
    if (pathname === "/signup") {
      openedByPushState.current = false;
      openModal();
    }
  }, [openModal, pathname]);

  useEffect(() => {
    function handlePopState() {
      if (window.location.pathname !== "/signup") {
        closeModal();
      } else {
        openModal();
      }
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [closeModal, openModal]);

  function handleClose() {
    closeModal();
    if (window.location.pathname === "/signup") {
      // If user navigated directly to /signup route, go home.
      // If modal was opened via pushState from another page, go back.
      if (window.history.state?.signupModal) {
        router.back();
      } else if (pathname === "/signup") {
        router.replace("/");
      } else {
        router.back();
      }
    }
  }

  return (
    <SignupModalPresenter
      isModalOpen={isModalOpen}
      isEmailForm={isEmailForm}
      email={email}
      onEmailChange={setEmail}
      onClose={handleClose}
      onSubmit={handleSignUp}
      onContinueApple={handleContinueApple}
      onContinueGoogle={handleGoogleSignIn}
      onShowEmailForm={() => setIsEmailForm(true)}
      onHideEmailForm={() => setIsEmailForm(false)}
      accountForm={
        getDataSource() === "api" ? (
          <AccountAccessForm
            mode={accessMode}
            onModeChange={setAccessMode}
            onDone={handleClose}
          />
        ) : undefined
      }
    />
  );
}
