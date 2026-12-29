import { describe, expect, it } from "vitest";
import { rewardsFaq } from "./rewardsFaq";

const program = { enabled: true, earning: false, pointsPerDollar: 5, expiryDays: 365, rewardsPerOrder: 1, earningOrdersPerDay: 4 };

describe("rewards questions", () => {
  it("answers with the settings from the CMS", () => {
    const text = rewardsFaq(program).map((item) => item.answer).join(" ");
    expect(text).toContain("5 points for every $1");
    expect(text).toContain("365 days after");
    expect(text).toContain("1 reward per order");
    expect(text).toContain("4 orders a day");
  });

  it("says whether points can be earned now", () => {
    expect(rewardsFaq(program)[0].answer).toMatch(/^Not yet/);
    expect(rewardsFaq({ ...program, earning: true })[0].answer).toMatch(/^Yes/);
  });

  it("has a question under every tab", () => {
    expect(new Set(rewardsFaq(program).map((item) => item.category)).size).toBe(4);
  });
});
