import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/src/components/shared/AppShell";
import { ToastProvider } from "@/src/components/shared/ToastProvider";
import { CartProvider } from "@/src/features/cart";
import { initialCartItems } from "@/src/features/cart/data/mockCart";
import { getDataSource } from "@/src/lib/api/dataSource";
import { SelectedLocationProvider } from "@/src/features/restaurants/hooks/useSelectedLocation";
import { AccountProvider } from "@/src/features/account/hooks/useAccount";
import { SignupModalProvider } from "@/src/features/signup/hooks/useSignupModal";


export const metadata: Metadata = {
  title: "Crunchicks Restaurant",
  description: "Crispy chicken, shawarma, and rice platters in Rochester, New York.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full">
        <SelectedLocationProvider>
          <ToastProvider>
            <AccountProvider>
              <SignupModalProvider>
                <CartProvider
                  initialItems={getDataSource() === "mock" ? initialCartItems : []}
                  persist={getDataSource() === "api"}
                >
                  <AppShell>{children}</AppShell>
                </CartProvider>
              </SignupModalProvider>
            </AccountProvider>
          </ToastProvider>
        </SelectedLocationProvider>
      </body>

    </html>
  );
}

