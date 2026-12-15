import { Suspense } from "react";
import { Card } from "@/src/components/ui/Card";
import { LoadingState } from "@/src/components/ui/LoadingState";
import { CatalogImportForm } from "@/src/features/cms/components/CatalogImportForm";
import { requireStaff } from "@/src/features/cms/services/staffSession.server";
import { getDataSource } from "@/src/lib/api/dataSource";

async function ImportForStaff() {
  const staff = await requireStaff();
  if (staff.role !== "admin") {
    return <Card className="p-6 text-sm text-secondary">Only administrators can import data.</Card>;
  }
  return <CatalogImportForm />;
}

export default function CmsImportPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">Importing needs the backend.</Card>;
  }

  return (
    <Suspense fallback={<LoadingState label="Loading" />}>
      <ImportForStaff />
    </Suspense>
  );
}
