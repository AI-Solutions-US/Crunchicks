import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsDemoOnly } from "@/src/features/cms/components/CmsDemoOnly";
import { CmsTable } from "@/src/features/cms/components/CmsTable";
import { PriceEditor } from "@/src/features/cms/components/PriceEditor";
import {
  loadRestaurantPicker,
  readRestaurantSelection,
  RestaurantPicker,
  type CmsSearchParams,
} from "@/src/features/cms/components/RestaurantPicker";
import { restaurantPricesPath } from "@/src/features/cms/services/catalogAdminService";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import type { RestaurantPrices } from "@/src/features/cms/types/catalogAdmin.types";
import { getDataSource } from "@/src/lib/api/dataSource";
import { isApiError } from "@/src/lib/api/errors";

const prices = [
  ["Classic Chicken Sandwich", "Base price", "$5.99", "Default"],
  ["3Pc Signature Chicken", "Base price", "$8.99", "Default"],
  ["8Pc Family Meal", "Base price", "$28.99", "Default"],
];

async function loadPrices(restaurantId: string): Promise<RestaurantPrices | null> {
  try {
    return await staffRequest<RestaurantPrices>(restaurantPricesPath(restaurantId));
  } catch (error) {
    if (isApiError(error) && error.code === "catalog_unavailable") return null;
    throw error;
  }
}

async function Pricing({ searchParams }: { searchParams: CmsSearchParams }) {
  const staff = await requireStaff();
  if (staff.role !== "admin") {
    return <Card className="p-6 text-sm text-secondary">Only administrators can change prices.</Card>;
  }
  const selection = await readRestaurantSelection(searchParams);
  const { restaurants, selected } = await loadRestaurantPicker(selection);
  const sheet = selected ? await loadPrices(selected.id) : null;

  return (
    <div className="space-y-6">
      <RestaurantPicker path="/cms/pricing" query={selection.query} restaurants={restaurants} selectedId={selected?.id} />
      {selected && !sheet ? (
        <Card className="p-6 text-sm text-secondary">There is no menu yet. Import one first.</Card>
      ) : null}
      {sheet ? <PriceEditor key={sheet.restaurantId} sheet={sheet} /> : null}
    </div>
  );
}

export default function CmsPricingPage({ searchParams }: { searchParams: CmsSearchParams }) {
  if (getDataSource() === "api") {
    return (
      <Suspense fallback={<LoadingState label="Loading prices" />}>
        <Pricing searchParams={searchParams} />
      </Suspense>
    );
  }
  return <CmsDemoOnly title="Pricing"><CmsTable title="Pricing" description="Review mock menu pricing before a future pricing service is connected." actionLabel="Add price rule" headers={["Product", "Rule", "Amount", "Scope"]} rows={prices} /></CmsDemoOnly>;
}
