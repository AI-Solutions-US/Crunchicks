import { describe, expect, it } from "vitest";
import { orderAfterMove, spendNeeded } from "./rewardList";
import type { Reward } from "./types/rewards.types";

function reward(id: string, points: number): Reward {
  return { id, points, productId: id, variantId: id, published: true, updatedAt: "" };
}

describe("rewards list", () => {
  it("says what a customer spends for a reward", () => {
    expect(spendNeeded(300, 10)).toBe("$30");
    expect(spendNeeded(250, 100)).toBe("$2.50");
  });

  it("moves a reward only among those with the same points", () => {
    const rewards = [reward("a", 300), reward("b", 300), reward("c", 600)];
    expect(orderAfterMove(rewards, "b", -1)).toEqual(["b", "a", "c"]);
    expect(orderAfterMove(rewards, "b", 1)).toEqual(["a", "b", "c"]);
    expect(orderAfterMove(rewards, "a", -1)).toEqual(["a", "b", "c"]);
  });
});
