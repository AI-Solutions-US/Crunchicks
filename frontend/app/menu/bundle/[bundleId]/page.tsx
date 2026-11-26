import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";

export function generateStaticParams() {
  return [{ bundleId: "bundle-1" }];
}

async function BundleContent({
  params,
}: {
  params: Promise<{ bundleId: string }>;
}) {
  const { bundleId } = await params;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <Link href="/menu" className="text-sm font-bold text-brand">
        ← Back to menu
      </Link>
      <Card className="mt-5 p-6 md:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand">
          Bundle
        </p>
        <h1 className="mt-3 text-3xl font-bold text-primary">
          Build Your Own Bundle
        </h1>
        <p className="mt-4 max-w-xl text-secondary">
          Choose items and combinations from the mock menu. Detailed
          combination rules require the supplied business data.
        </p>
        <p className="mt-6 text-xs text-secondary">Bundle ID: {bundleId}</p>
        <Link
          href="/menu"
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-brand px-6 text-sm font-bold text-white"
        >
          Browse menu
        </Link>
      </Card>
    </div>
  );
}

export default function BundlePage({
  params,
}: {
  params: Promise<{ bundleId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-5 py-12 text-secondary">
          Loading bundle...
        </div>
      }
    >
      <BundleContent params={params} />
    </Suspense>
  );
}
