import type { PointsEntry } from "./types/rewards.types";

export function pointsText(points: number): string {
  return `${points.toLocaleString("en-US")} ${points === 1 ? "point" : "points"}`;
}

/** With a sign, such as "+118" or "−300". */
export function changeText(points: number): string {
  return `${points < 0 ? "−" : "+"}${Math.abs(points).toLocaleString("en-US")}`;
}

/** What changed the points, in the customer's words. */
export function entryText({ kind, points, orderNumber }: Pick<PointsEntry, "kind" | "points" | "orderNumber">): string {
  const order = orderNumber ? `order ${orderNumber}` : "an order";
  switch (kind) {
    case "earned":
      return `Earned with ${order}`;
    case "spent":
      return `Used for ${order}`;
    case "returned":
      return `Returned from ${order}`;
    case "refunded":
      return `Taken back after a refund of ${order}`;
    case "expired":
      return "Expired";
    case "adjusted":
      return points > 0 ? "Added by Crunchicks" : "Removed by Crunchicks";
  }
}

/** Points still missing for the next reward, or null when every reward is within reach. */
export function pointsToNext(balance: number, levels: number[]): number | null {
  const next = levels.filter((level) => level > balance).sort((left, right) => left - right)[0];
  return next === undefined ? null : next - balance;
}
