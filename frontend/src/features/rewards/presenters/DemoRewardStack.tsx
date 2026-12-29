"use client";

import type { CSSProperties } from "react";
import { FoodIllustration } from "@/src/components/shared/FoodIllustration";
import { useRewardsStack } from "../hooks/useRewardsStack";
import type { RewardTier } from "../types/rewards.types";

const stackTopOffsets = {
  mobile: [131, 139, 148, 157, 166],
  desktop: [150, 165, 180, 195, 210],
};

const stackScaleByDistance = [1, 0.9, 0.8, 0.7, 0.6];
const stackBrightnessByDistance = [1, 0.9, 0.9, 0.8, 0.7];

/** The demo's rewards as sticky, stacked cards. */
export function DemoRewardStack({ tiers, pointsPerDollar }: { tiers: RewardTier[]; pointsPerDollar: number }) {
  const { activeIndex, registerItem } = useRewardsStack(tiers.length);

  return (
    <section
      id="rewards"
      className="scroll-mt-28 bg-wood px-4 py-12 text-white"
    >
      <div className="mx-auto grid max-w-[1120px] gap-8 md:grid-cols-[0.9fr_1.1fr]">
        <div className="top-0 self-start md:sticky md:top-[150px]">
          <p className="font-script text-4xl leading-none text-white">
            Rewards
          </p>
          <h2 className="mt-2 text-4xl font-bold md:text-[52px]">$1 =</h2>
          <p className="text-4xl font-bold md:text-[52px]">{pointsPerDollar} Points</p>
          <p className="mt-2 text-lg font-bold">
            Dig in and let the rewards roll in!
          </p>
          <p className="mt-3 max-w-md text-sm leading-6 text-white">
            Keep stacking points and your next favorite is on us.
          </p>
        </div>

        <div className="relative">
          {tiers.map((tier, index) => {
            const distance = activeIndex - index;
            const scale =
              stackScaleByDistance[Math.min(distance, stackScaleByDistance.length - 1)] ??
              1;
            const brightness =
              stackBrightnessByDistance[
                Math.min(distance, stackBrightnessByDistance.length - 1)
              ] ?? 1;

            return (
              <div
                key={tier.title}
                ref={registerItem(index)}
                className="rewards-stack-item relative flex items-start justify-center md:justify-start"
              >
                <article
                  className="rewards-stack-card w-[90%] rounded-xl bg-white p-4 text-center text-primary shadow-xl md:w-[400px]"
                  style={
                    {
                      "--stack-top-mobile": `${stackTopOffsets.mobile[index % stackTopOffsets.mobile.length]}px`,
                      "--stack-top-desktop": `${stackTopOffsets.desktop[index % stackTopOffsets.desktop.length]}px`,
                      zIndex: index + 1,
                      transform: `scale(${scale})`,
                      filter: `brightness(${brightness})`,
                    } as CSSProperties
                  }
                >
                  <FoodIllustration
                    variant={tier.art}
                    className="mx-auto h-28 w-full bg-white"
                  />
                  <p className="mt-2 text-xs font-bold uppercase tracking-[0.08em] text-success">
                    {tier.points} points
                  </p>
                  <h3 className="mt-1 text-lg font-bold">{tier.title}</h3>
                  <p className="mt-1 text-sm leading-5 text-secondary">
                    {tier.description}
                  </p>
                </article>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
