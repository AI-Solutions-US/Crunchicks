import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { ChooseRestaurantState } from "@/src/features/menu/components/MenuStoreStates";
import { MenuSectionPresenter } from "@/src/features/menu/presenters/MenuSectionPresenter";
import { getMenuSections } from "@/src/features/menu/services/menuService";
import { loadForSelectedRestaurant } from "@/src/features/menu/services/storeContext";

async function MenuSectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ sectionId: string }>;
  searchParams: Promise<{ sectionId?: string | string[] }>;
}) {
  const [{ sectionId }, query, result] = await Promise.all([
    params,
    searchParams,
    loadForSelectedRestaurant((restaurantId) => getMenuSections(restaurantId)),
  ]);

  const querySectionId = Array.isArray(query.sectionId)
    ? query.sectionId[0]
    : query.sectionId;
  const initialSectionId = querySectionId ?? sectionId;

  if (result.status === "restaurant-required") {
    return (
      <ChooseRestaurantState
        reason={result.reason}
        callbackPath={`/menu/section/${encodeURIComponent(initialSectionId)}`}
      />
    );
  }

  return (
    <MenuSectionPresenter
      sections={result.data}
      initialSectionId={initialSectionId}
    />
  );
}

export default function MenuSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ sectionId: string }>;
  searchParams: Promise<{ sectionId?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading menu" size="inline" />}>
      <MenuSectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
