import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { MenuPickerModal } from "@/src/features/menu/components/MenuPickerModal";
import { ProductCustomizationContainer } from "@/src/features/menu/containers/ProductCustomizationContainer";
import { menuItems } from "@/src/features/menu/data/mockMenu";
import { ChooseRestaurantState } from "@/src/features/menu/components/MenuStoreStates";
import { getProductCustomization } from "@/src/features/menu/services/customizationService";
import {
  API_MODE_STATIC_PARAM,
  loadForSelectedRestaurant,
} from "@/src/features/menu/services/storeContext";
import { getDataSource } from "@/src/lib/api/dataSource";

type PickerSearchParams = {
  callbackUrl?: string | string[];
  isEdit?: string | string[];
  isFromCart?: string | string[];
  cartLineId?: string | string[];
};

export function generateStaticParams() {
  // API product IDs are store-specific and unknown at build time; the route
  // renders dynamically for any ID. Cache Components needs one sample param.
  if (getDataSource() === "api") {
    return [{ productId: API_MODE_STATIC_PARAM }];
  }

  return menuItems.map((item) => ({
    productId: item.id,
  }));
}

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

async function MenuPickerContent({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<PickerSearchParams>;
}) {
  const [{ productId }, query] = await Promise.all([params, searchParams]);
  const result = await loadForSelectedRestaurant((restaurantId) =>
    getProductCustomization(productId, restaurantId),
  );

  if (result.status === "restaurant-required") {
    return (
      <ChooseRestaurantState
        reason={result.reason}
        callbackPath={`/menu/picker/${encodeURIComponent(productId)}`}
      />
    );
  }

  const customization = result.data;

  if (!customization) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-3xl font-bold text-primary">Item not found</h1>
        <Link href="/menu" className="mt-4 inline-block font-bold text-brand">
          Return to menu
        </Link>
      </div>
    );
  }

  const isEdit =
    firstValue(query.isEdit) === "true" ||
    firstValue(query.isFromCart) === "true";
  const callbackUrl = firstValue(query.callbackUrl);
  const cartLineId = firstValue(query.cartLineId);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface md:min-h-[calc(100vh-6rem)]">
      <MenuPickerModal
        mode="standalone"
        callbackUrl={callbackUrl ?? (isEdit ? "/bag" : "/menu")}
      >
        <ProductCustomizationContainer
          customization={customization}
          mode={isEdit ? "edit" : "add"}
          cartLineId={cartLineId}
          callbackUrl={callbackUrl ?? (isEdit ? "/bag" : "/menu")}
        />
      </MenuPickerModal>
    </div>
  );
}

export default function MenuPickerPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<PickerSearchParams>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading menu item" size="inline" />}>
      <MenuPickerContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
