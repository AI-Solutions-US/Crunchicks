import { Suspense } from "react";
import { MenuSectionPresenter } from "@/src/features/menu/presenters/MenuSectionPresenter";
import { getMenuSections } from "@/src/features/menu/services/menuService";
import { menuCategories } from "@/src/features/menu/data/mockMenu";

export function generateStaticParams() {
  return menuCategories.map((category) => ({
    sectionId: category.id,
  }));
}

async function MenuSectionContent({
  params,
  searchParams,
}: {
  params: Promise<{ sectionId: string }>;
  searchParams: Promise<{ sectionId?: string | string[] }>;
}) {
  const [{ sectionId }, query, sections] = await Promise.all([
    params,
    searchParams,
    getMenuSections(),
  ]);

  const querySectionId = Array.isArray(query.sectionId)
    ? query.sectionId[0]
    : query.sectionId;

  return (
    <MenuSectionPresenter
      sections={sections}
      initialSectionId={querySectionId ?? sectionId}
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
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-5 py-12 text-secondary">
          Loading menu...
        </div>
      }
    >
      <MenuSectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
