import { Suspense } from "react";
import { MenuPickerModal } from "@/src/features/menu/components/MenuPickerModal";
import { ProductCustomizationContainer } from "@/src/features/menu/containers/ProductCustomizationContainer";
import { menuItems } from "@/src/features/menu/data/mockMenu";
import { getProductCustomization } from "@/src/features/menu/services/customizationService";

type PickerSearchParams = {
  callbackUrl?: string | string[];
  isEdit?: string | string[];
  isFromCart?: string | string[];
  cartLineId?: string | string[];
};

export function generateStaticParams() {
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
  const customization = await getProductCustomization(productId);

  if (!customization) return null;

  const isEdit =
    firstValue(query.isEdit) === "true" ||
    firstValue(query.isFromCart) === "true";
  const callbackUrl = firstValue(query.callbackUrl);
  const cartLineId = firstValue(query.cartLineId);
  const destination = callbackUrl ?? (isEdit ? "/bag" : "/menu");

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
