import type { ReactNode } from "react";
import { Card } from "@/src/components/ui/Card";
import { getDataSource } from "@/src/lib/api/dataSource";

/** Shows demo CMS content in mock mode only, never as if it were real data. */
export function CmsDemoOnly({ title, children }: { title: string; children: ReactNode }) {
  if (getDataSource() === "mock") return children;

  return (
    <Card className="p-6">
      <p className="text-sm text-secondary">{title} are not available yet.</p>
    </Card>
  );
}
