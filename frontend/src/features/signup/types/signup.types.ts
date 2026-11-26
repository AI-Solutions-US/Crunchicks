export type SignupAccount = { name: string; email: string; signedIn: boolean };

export type SignupModalState = {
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
  openModal: () => void;
};

export type SignupModalProps = {
  isModalOpen: boolean;
  onClose: () => void;
  onSubmit: (email: string) => void;
};