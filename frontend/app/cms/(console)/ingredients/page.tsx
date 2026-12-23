import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsFoodStudio } from "@/src/features/cms/components/CmsFoodStudio";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function CmsFoodStudioPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }
  return (
    <Suspense fallback={<LoadingState label="Loading the Food Studio" />}>
      <CmsFoodStudio />
    </Suspense>
  );
}
