import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { RestaurantDetailsForm } from "@/src/features/cms/components/RestaurantDetailsForm";
import { cmsRestaurantsPath } from "@/src/features/cms/services/catalogAdminService";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import type { CmsRestaurant } from "@/src/features/cms/types/catalogAdmin.types";
import { getDataSource } from "@/src/lib/api/dataSource";

async function NewRestaurant() {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  const restaurants = await staffRequest<{ items: CmsRestaurant[] }>(cmsRestaurantsPath);

  return (
    <div className="space-y-4">
      <Link href="/cms/restaurants" className="text-sm font-bold text-brand hover:underline">
        ← Restaurants
      </Link>
      <RestaurantDetailsForm menuSources={restaurants.items.filter((restaurant) => restaurant.hasMenu)} />
    </div>
  );
}

export default function CmsNewRestaurantPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <NewRestaurant />
    </Suspense>
  );
}
