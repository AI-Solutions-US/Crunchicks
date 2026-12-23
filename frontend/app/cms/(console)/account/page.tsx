import { Card } from "@/src/components/ui/Card";
import { ChangePasswordForm } from "@/src/features/cms/components/ChangePasswordForm";
import { getDataSource } from "@/src/lib/api/dataSource";

export default function CmsAccountPage() {
  if (getDataSource() === "mock") {
    return <Card className="p-6 text-sm text-secondary">Accounts need the backend.</Card>;
  }

  return (
    <Card className="p-6">
      <h2 className="mb-5 text-lg font-bold text-primary">Change password</h2>
      <ChangePasswordForm />
    </Card>
  );
}
