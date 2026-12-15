import { formatAmount } from "../orderFormat";

type Props = {
  subtotal: string;
  tax: string | null;
  total: string | null;
  currency: string;
};

export function TotalRows({ subtotal, tax, total, currency }: Props) {
  const rows = [
    ["Subtotal", subtotal],
    ["Tax", tax],
    ["Total", total],
  ] as const;
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([label, amount]) => (
        <div
          key={label}
          className={`flex justify-between ${label === "Total" ? "border-t border-border pt-2 text-base font-bold" : ""}`}
        >
          <dt>{label}</dt>
          <dd>{amount === null ? "—" : formatAmount(amount, currency)}</dd>
        </div>
      ))}
    </dl>
  );
}
