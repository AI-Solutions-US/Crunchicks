import { formatAmount } from "../orderFormat";
import type { Order } from "../types/order.types";

export function OrderItems({ order }: { order: Order }) {
  return (
    <ul className="divide-y divide-border">
      {order.items.map((item, index) => {
        const details = [item.variantName, ...item.options].filter(Boolean).join(", ");
        return (
          <li key={index} className="flex justify-between gap-4 py-3 text-sm">
            <div>
              <p className="font-bold text-primary">
                {item.quantity} × {item.name}
              </p>
              {details ? <p className="mt-0.5 text-secondary">{details}</p> : null}
            </div>
            <p className="tabular-nums text-primary">{formatAmount(item.lineTotal, order.currency)}</p>
          </li>
        );
      })}
    </ul>
  );
}
