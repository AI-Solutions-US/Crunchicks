import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CmsRewards } from "@/src/features/cms/components/CmsRewards";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function CmsRewardsPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }
  return (
    <Suspense fallback={<LoadingState label="Loading rewards" />}>
      <CmsRewards />
    </Suspense>
  );
}
