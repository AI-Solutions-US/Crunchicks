import { Suspense } from "react";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { LiveRewards, RewardsContainer } from "@/src/features/rewards";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function RewardsPage() {
  if (getDataSource() === "mock") return <RewardsContainer />;
  return (
    <Suspense fallback={<LoadingState label="Loading rewards" />}>
      <LiveRewards />
    </Suspense>
  );
}
