import type { Metadata } from "next";
import { Card } from "@/src/components/ui/Card";
import { SignInForm } from "@/src/features/cms/components/SignInForm";
import { getDataSource } from "@/src/lib/api/dataSource";

export const metadata: Metadata = {
  title: "CMS sign in | Crunchicks",
  robots: { index: false, follow: false },
};

export default function CmsLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-5 py-12">
      <Card className="w-full max-w-sm p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-primary">Staff sign in</h1>
        {getDataSource() === "mock" ? (
          <p className="mt-3 text-sm leading-6 text-secondary">
            Sign-in is not used with demo data. It needs the backend
            (NEXT_PUBLIC_DATA_SOURCE=api).
          </p>
        ) : (
          <>
            <p className="mb-6 mt-2 text-sm leading-6 text-secondary">
              For restaurant staff only. Ask an administrator if you need an
              account or a new password.
            </p>
            <SignInForm />
          </>
        )}
      </Card>
    </div>
  );
}
