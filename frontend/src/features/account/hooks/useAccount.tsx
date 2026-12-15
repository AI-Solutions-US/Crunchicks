"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getDataSource } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";
import {
  forgetSignedInHint,
  getAccount,
  mayBeSignedIn,
  signOut as requestSignOut,
} from "../services/accountService";
import type { Customer } from "../types/account.types";

type AccountState =
  | { status: "loading" | "guest" | "error"; customer: null }
  | { status: "signed-in"; customer: Customer };

type AccountContextValue = AccountState & {
  /** Use the account returned by a sign-in, registration, or profile change. */
  setCustomer: (customer: Customer) => void;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
};

const LOADING: AccountState = { status: "loading", customer: null };
const GUEST: AccountState = { status: "guest", customer: null };

const AccountContext = createContext<AccountContextValue | null>(null);

async function loadAccount(): Promise<AccountState> {
  if (getDataSource() === "mock" || !mayBeSignedIn()) return GUEST;
  try {
    return { status: "signed-in", customer: await getAccount() };
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      forgetSignedInHint();
      return GUEST;
    }
    return { status: "error", customer: null };
  }
}

/** The signed-in customer in API mode. In mock mode everyone is a guest. */
export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AccountState>(LOADING);

  useEffect(() => {
    let current = true;
    void loadAccount().then((next) => {
      // A sign-in that finished first is newer than this answer.
      if (current) setState((now) => (now.status === "loading" ? next : now));
    });
    return () => {
      current = false;
    };
  }, []);

  const setCustomer = useCallback(
    (customer: Customer) => setState({ status: "signed-in", customer }),
    [],
  );
  const signOut = useCallback(async () => {
    await requestSignOut();
    setState(GUEST);
  }, []);
  const reload = useCallback(async () => {
    setState(LOADING);
    setState(await loadAccount());
  }, []);

  const value = useMemo(
    () => ({ ...state, setCustomer, signOut, reload }),
    [state, setCustomer, signOut, reload],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error("useAccount must be used within AccountProvider");
  return context;
}
