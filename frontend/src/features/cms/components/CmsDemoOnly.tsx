import type { ReactNode } from "react";
import { Card } from "@/src/components/ui/Card";
import { getDataSource } from "@/src/lib/api/dataSource";

/** Shows demo CMS content in mock mode only, never as if it were real data. */
export function CmsDemoOnly({ title, children }: { title: string; children: ReactNode }) {
  if (getDataSource() === "mock") return children;

  return (
    <Card className="p-6">
      <h2 className="text-xl font-bold text-primary">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-secondary">
        This section is not available yet.
      </p>
    </Card>
  );
}
