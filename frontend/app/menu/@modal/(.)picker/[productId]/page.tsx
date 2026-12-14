import { Suspense } from "react";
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

async function InterceptedMenuPickerContent({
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

  const isEdit =
    firstValue(query.isEdit) === "true" ||
    firstValue(query.isFromCart) === "true";
  const callbackUrl = firstValue(query.callbackUrl);
  const cartLineId = firstValue(query.cartLineId);
  const destination = callbackUrl ?? (isEdit ? "/bag" : "/menu");

  if (result.status === "restaurant-required") {
    return (
      <MenuPickerModal mode="intercepted" callbackUrl={destination}>
        <ChooseRestaurantState reason={result.reason} callbackPath={destination} />
      </MenuPickerModal>
    );
  }

  const customization = result.data;
  if (!customization) return null;

  return (
    <MenuPickerModal mode="intercepted" callbackUrl={destination}>
      <ProductCustomizationContainer
        customization={customization}
        mode={isEdit ? "edit" : "add"}
        cartLineId={cartLineId}
        callbackUrl={destination}
        closeMode="back"
      />
    </MenuPickerModal>
  );
}

export default function InterceptedMenuPickerPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string }>;
  searchParams: Promise<PickerSearchParams>;
}) {
  return (
    <Suspense fallback={null}>
      <InterceptedMenuPickerContent
        params={params}
        searchParams={searchParams}
      />
    </Suspense>
  );
}
