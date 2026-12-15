import type { AccountAccessMode } from "@/src/features/account/components/AccountAccessForm";

export type SignupAccount = { name: string; email: string; signedIn: boolean };

export type SignupModalState = {
  /** API mode: which account form the dialog shows. */
  accessMode: AccountAccessMode;
  isModalOpen: boolean;
  isEmailForm: boolean;
  email: string;
  account: SignupAccount;
};

export type SignupModalActions = {
  setIsModalOpen: (open: boolean) => void;
  setIsEmailForm: (isEmail: boolean) => void;
  setEmail: (email: string) => void;
  handleContinueApple: () => void;
  handleGoogleSignIn: () => void;
  handleSignUp: (email: string) => void;
  closeModal: () => void;
  toggleForm: () => void;
  openModal: (mode?: AccountAccessMode) => void;
  setAccessMode: (mode: AccountAccessMode) => void;
};

export type SignupModalProps = {
  isModalOpen: boolean;
  onClose: () => void;
  onSubmit: (email: string) => void;
};