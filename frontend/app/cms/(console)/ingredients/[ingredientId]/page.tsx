import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsIngredient } from "@/src/features/cms/components/CmsFoodStudio";
import { getDataSource } from "@/src/lib/api/dataSource";

type Params = Promise<{ ingredientId: string }>;

async function Ingredient({ params }: { params: Params }) {
  return <CmsIngredient ingredientId={decodeURIComponent((await params).ingredientId)} />;
}

export default function CmsIngredientPage({ params }: { params: Params }) {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }
  return (
    <Suspense fallback={<LoadingState label="Loading the ingredient" />}>
      <Ingredient params={params} />
    </Suspense>
  );
}
