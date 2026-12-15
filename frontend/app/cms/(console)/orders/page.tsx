import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import {
  loadRestaurantPicker,
  readRestaurantSelection,
  RestaurantPicker,
  type CmsSearchParams,
} from "@/src/features/cms/components/RestaurantPicker";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { StaffOrderBoard } from "@/src/features/orders/components/StaffOrderBoard";
import { getDataSource } from "@/src/lib/api/dataSource";

async function Orders({ searchParams }: { searchParams: CmsSearchParams }) {
  await requireStaff();
  const selection = await readRestaurantSelection(searchParams);
  const { restaurants, selectedId } = await loadRestaurantPicker(selection);

  return (
    <div className="space-y-6">
      <RestaurantPicker path="/cms/orders" query={selection.query} restaurants={restaurants} selectedId={selectedId} />
      {selectedId ? <StaffOrderBoard key={selectedId} restaurantId={selectedId} /> : null}
    </div>
  );
}

export default function CmsOrdersPage({ searchParams }: { searchParams: CmsSearchParams }) {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}
