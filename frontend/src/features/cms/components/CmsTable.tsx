import type { ReactNode } from "react";
import { Card } from "@/src/components/ui/Card";

type CmsTableProps = {
  title?: string;
  description: string;
  actionLabel?: string;
  headers: string[];
  rows: ReactNode[][];
};

export function CmsTable({ title, description, actionLabel, headers, rows }: CmsTableProps) {
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5">
        <div>
          {title ? <h2 className="text-lg font-bold text-primary">{title}</h2> : null}
          <p className="mt-1 text-sm text-secondary">{description}</p>
        </div>
        {actionLabel ? <button type="button" className="inline-flex min-h-11 items-center rounded-[var(--control-radius)] bg-brand px-5 text-sm font-bold text-white">{actionLabel}</button> : null}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-surface text-secondary"><tr>{headers.map((header) => <th key={header} className="px-5 py-3 font-bold">{header}</th>)}</tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index} className="border-t border-border">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-5 py-4 text-primary">{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}
