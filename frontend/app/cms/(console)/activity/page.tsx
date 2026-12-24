import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { ActivityLog } from "@/src/features/cms/components/ActivityLog";
import { activityPath } from "@/src/features/cms/services/operationsService";
import type { ActivityPage } from "@/src/features/cms/types/operations.types";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

async function Activity() {
  const staff = await requireStaff();
  if (staff.role !== "admin") {
    return <Card className="p-6 text-sm text-secondary">Only administrators can see the activity.</Card>;
  }
  return <ActivityLog initial={await staffRequest<ActivityPage>(activityPath)} />;
}

export default function CmsActivityPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <Activity />
    </Suspense>
  );
}
