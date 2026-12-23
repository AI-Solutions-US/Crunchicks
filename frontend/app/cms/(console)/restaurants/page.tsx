import Link from "next/link";
import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import {
  loadRestaurantPicker,
  readRestaurantSelection,
  RestaurantPicker,
  type CmsSearchParams,
} from "@/src/features/cms/components/RestaurantPicker";
import { RestaurantDetailsForm } from "@/src/features/cms/components/RestaurantDetailsForm";
import { cmsRestaurantPath } from "@/src/features/cms/services/catalogAdminService";
import type { CmsRestaurant } from "@/src/features/cms/types/catalogAdmin.types";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import { OrderingSettingsForm } from "@/src/features/orders/components/OrderingSettingsForm";
import { orderingSettingsPath } from "@/src/features/orders/services/staffOrderService";
import type { RestaurantOrdering } from "@/src/features/orders/types/order.types";
import { getDataSource } from "@/src/lib/api/dataSource";

async function Restaurants({ searchParams }: { searchParams: CmsSearchParams }) {
  const staff = await requireStaff();
  const selection = await readRestaurantSelection(searchParams);
  const { restaurants, selected } = await loadRestaurantPicker(selection);
  const isAdmin = staff.role === "admin";
  const [ordering, details] = selected
    ? await Promise.all([
        staffRequest<RestaurantOrdering>(orderingSettingsPath(selected.id)),
        isAdmin ? staffRequest<CmsRestaurant>(cmsRestaurantPath(selected.id)) : null,
      ])
    : [null, null];

  return (
    <div className="space-y-6">
      <div className="flex flex-col-reverse gap-3 md:flex-row md:items-end">
        <div className="min-w-0 grow">
          <RestaurantPicker path="/cms/restaurants" query={selection.query} restaurants={restaurants} selectedId={selected?.id} />
        </div>
        {isAdmin ? (
          <Link
            href="/cms/restaurants/new"
            className="inline-flex min-h-11 shrink-0 items-center self-start rounded-[var(--control-radius)] bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            Add restaurant
          </Link>
        ) : null}
      </div>
      {selected ? (
        // One keyed wrapper, so switching restaurants replaces both forms.
        <div key={selected.id} className="space-y-6">
          {details ? <RestaurantDetailsForm restaurant={details} /> : null}
          {ordering ? <OrderingSettingsForm ordering={ordering} canEdit={isAdmin} /> : null}
        </div>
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
