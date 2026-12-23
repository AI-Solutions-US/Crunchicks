import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsOverview } from "@/src/features/cms/components/CmsOverview";
import { getDataSource } from "@/src/lib/api/dataSource";

const demoAreas = [
  { title: "Products", description: "Menu item names, categories, and publishing state.", href: "/cms/products" },
  { title: "Combinations", description: "Items sold together.", href: "/cms/combinations" },
  { title: "Pricing", description: "Base prices and restaurant prices.", href: "/cms/pricing" },
  { title: "Images", description: "Product and promotion pictures.", href: "/cms/images" },
  { title: "Promotions", description: "Where offers appear, and when.", href: "/cms/promotions" },
];

export default function CmsPage() {
  if (getDataSource() === "mock") {
    return (
      <Card className="divide-y divide-border">
        {demoAreas.map(({ title, description, href }) => (
          <Link key={href} href={href} className="block px-5 py-4 hover:bg-surface">
            <span className="block font-bold text-primary">{title}</span>
            <span className="mt-0.5 block text-sm text-secondary">{description}</span>
          </Link>
        ))}
      </Card>
    );
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <CmsOverview />
    </Suspense>
  );
}
