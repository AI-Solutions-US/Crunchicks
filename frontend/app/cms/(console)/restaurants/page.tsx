import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import {
  loadRestaurantPicker,
  readRestaurantSelection,
  RestaurantPicker,
  type CmsSearchParams,
} from "@/src/features/cms/components/RestaurantPicker";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import { OrderingSettingsForm } from "@/src/features/orders/components/OrderingSettingsForm";
import { orderingSettingsPath } from "@/src/features/orders/services/staffOrderService";
import type { RestaurantOrdering } from "@/src/features/orders/types/order.types";
import { getDataSource } from "@/src/lib/api/dataSource";

async function Restaurants({ searchParams }: { searchParams: CmsSearchParams }) {
  const staff = await requireStaff();
  const selection = await readRestaurantSelection(searchParams);
  const { restaurants, selected } = await loadRestaurantPicker(selection);
  const ordering = selected
    ? await staffRequest<RestaurantOrdering>(orderingSettingsPath(selected.id))
    : null;

  return (
    <div className="space-y-6">
      <RestaurantPicker path="/cms/restaurants" query={selection.query} restaurants={restaurants} selectedId={selected?.id} />
      {ordering ? (
        <OrderingSettingsForm
          key={ordering.restaurantId}
          ordering={ordering}
          canEdit={staff.role === "admin"}
        />
      ) : null}
    </div>
  );
}

export default function CmsRestaurantsPage({ searchParams }: { searchParams: CmsSearchParams }) {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <Restaurants searchParams={searchParams} />
    </Suspense>
  );
}
