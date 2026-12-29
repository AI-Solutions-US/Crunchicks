import { describe, expect, it } from "vitest";
import { changeText, entryText, pointsText, pointsToNext } from "./pointsText";

describe("points", () => {
  it("are written with a sign and a unit", () => {
    expect(pointsText(1)).toBe("1 point");
    expect(pointsText(1200)).toBe("1,200 points");
    expect(changeText(118)).toBe("+118");
    expect(changeText(-300)).toBe("−300");
  });

  it("say where they came from", () => {
    expect(entryText({ kind: "earned", points: 118, orderNumber: "A3K9P" })).toBe("Earned with order A3K9P");
    expect(entryText({ kind: "adjusted", points: -5, orderNumber: null })).toBe("Removed by Crunchicks");
  });

  it("count down to the next reward", () => {
    expect(pointsToNext(640, [300, 600, 900, 1200])).toBe(260);
    expect(pointsToNext(600, [600, 300])).toBeNull();
    expect(pointsToNext(0, [])).toBeNull();
  });
});
