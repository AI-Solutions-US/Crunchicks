import { LocationBanner } from "@/src/components/shared/LocationBanner";
import { MenuSectionBrowser } from "../components/MenuSectionBrowser";
import { EmptyMenuState } from "../components/MenuStoreStates";
import type { MenuSection } from "../types/menu.types";

export function MenuSectionPresenter({
  sections,
  initialSectionId,
}: {
  sections: MenuSection[];
  initialSectionId: string | null;
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface pb-14 md:min-h-[calc(100vh-6rem)]">
      <LocationBanner
        callbackPath={
          initialSectionId ? `/menu/section/${initialSectionId}` : "/menu"
        }
      />
      {sections.length > 0 ? (
        <MenuSectionBrowser
          sections={sections}
          initialSectionId={initialSectionId}
        />
      ) : (
        <EmptyMenuState
          callbackPath={
            initialSectionId ? `/menu/section/${initialSectionId}` : "/menu"
          }
        />
      )}
    </div>
  );
}
