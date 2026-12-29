import { DishPicture } from "@/src/components/shared/DishPicture";
import { DEFAULT_DISH, dishFor } from "@/src/features/food-art/dishFor";
import type { PublicReward } from "../types/rewards.types";

/** Rewards grouped by the points they need, fewest first. */
export function RewardLevels({ rewards }: { rewards: PublicReward[] }) {
  const levels = [...new Set(rewards.map((reward) => reward.points))];

  return (
    <section id="rewards" className="scroll-mt-28 bg-wood px-4 py-12 text-white">
      <div className="mx-auto max-w-[1120px]">
        <h2 className="text-3xl font-bold md:text-[40px]">What your points get you</h2>
        {/* Levels with few rewards share a row. */}
        <div className="mt-8 flex flex-wrap gap-x-3 gap-y-8">
          {levels.map((points) => (
            <section key={points} aria-label={`${points} points`}>
              <h3 className="text-xl font-bold text-sun">{points.toLocaleString("en-US")} points</h3>
              <ul className="mt-3 flex flex-wrap gap-3">
                {rewards.filter((reward) => reward.points === points).map((reward) => {
                  const photo = reward.mediaRefs[0];
                  return (
                    <li key={reward.id} className="w-[calc(50vw-1.5rem)] max-w-[214px] overflow-hidden rounded-xl bg-white text-primary md:w-[214px]">
                      <DishPicture
                        photo={photo && photo.files.length > 0 ? photo : undefined}
                        variant={dishFor(reward.productName) ?? DEFAULT_DISH}
                        sizes="214px"
                        className="aspect-[4/3] w-full bg-white"
                      />
                      <div className="p-3">
                        <p className="font-bold leading-5">{reward.productName}</p>
                        {reward.variantName ? <p className="mt-0.5 text-sm text-secondary">{reward.variantName}</p> : null}
                        {photo?.aiMade ? <p className="mt-1 text-xs text-secondary">Picture made with AI</p> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
