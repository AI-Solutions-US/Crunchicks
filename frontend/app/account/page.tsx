import type { Metadata } from "next";
import { FeatureUnavailable } from "@/src/components/shared/FeatureUnavailable";
import { AccountPanel } from "@/src/features/account/components/AccountPanel";
import { getDataSource } from "@/src/lib/api/dataSource";

export const metadata: Metadata = { title: "Your account | Crunchicks" };

export default function AccountPage() {
  if (getDataSource() === "mock") {
    return <FeatureUnavailable title="Your account" description="Accounts need the backend." />;
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <h1 className="mb-6 text-3xl font-bold text-primary">Your account</h1>
      <AccountPanel />
    </div>
  );
}
