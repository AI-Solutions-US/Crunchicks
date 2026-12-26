import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsSharedChoices } from "@/src/features/cms/components/CmsSharedChoices";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function CmsSharedChoicesPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }
  return (
    <Suspense fallback={<LoadingState label="Loading shared choices" />}>
      <CmsSharedChoices />
    </Suspense>
  );
}
