import type { Reward } from "./types/rewards.types";

/** What a customer spends to earn these points, such as "$30". */
export function spendNeeded(points: number, pointsPerDollar: number): string {
  const dollars = points / pointsPerDollar;
  return `$${Number.isInteger(dollars) ? dollars : dollars.toFixed(2)}`;
}

/** Every reward ID, after moving one up or down among those with the same points. */
export function orderAfterMove(rewards: Reward[], id: string, by: -1 | 1): string[] {
  const ids = rewards.map((reward) => reward.id);
  const index = ids.indexOf(id);
  const other = rewards[index + by];
  if (index < 0 || !other || other.points !== rewards[index].points) return ids;
  [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
  return ids;
}
