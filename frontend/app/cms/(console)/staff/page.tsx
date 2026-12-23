import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { StaffManager } from "@/src/features/cms/components/StaffManager";
import { staffPath } from "@/src/features/cms/services/operationsService";
import type { StaffAccount } from "@/src/features/cms/types/operations.types";
import { requireStaff, staffRequest } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

async function Staff() {
  const staff = await requireStaff();
  if (staff.role !== "admin") {
    return <Card className="p-6 text-sm text-secondary">Only administrators can manage staff accounts.</Card>;
  }
  const accounts = await staffRequest<{ items: StaffAccount[] }>(staffPath);
  return <StaffManager initial={accounts.items} ownId={staff.id} />;
}

export default function CmsStaffPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">This section needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <Staff />
    </Suspense>
  );
}
