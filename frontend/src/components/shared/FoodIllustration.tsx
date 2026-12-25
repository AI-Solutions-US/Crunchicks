import type { CSSProperties } from "react";
import { dishIdOf, getDish } from "@/src/features/food-art/dishFor";
import { hasDishPhoto } from "@/src/features/food-art/dishPhotos";
import { foodSrc } from "@/src/features/food-art/foodFile";

type FoodIllustrationProps = {
  /** A dish ID, or a demo name such as "sandwich". */
  variant?: string;
  className?: string;
  /** Shows the parts of the dish apart from each other. */
  exploded?: boolean;
  /** For pictures visible as soon as the page opens. */
  eager?: boolean;
};

const move =
  "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

function shift([x, y]: readonly [number, number]) {
  return `translate(${x - 50}%, ${y - 50}%)`;
}

/** A menu picture: a photo from the menu boards where there is one. Decorative: the name of the dish is always beside it. */
export function FoodIllustration({
  variant = "chicken",
  className = "",
  exploded = false,
  eager = false,
}: FoodIllustrationProps) {
  const id = dishIdOf(variant);
  if (id && !exploded && hasDishPhoto(id)) {
    return (
      <div className={`overflow-hidden ${className}`} aria-hidden="true">
        {/* Small files made for this size; there is nothing left to optimize. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={foodSrc(`dishes/${id}`)}
          alt=""
          draggable={false}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full select-none object-contain"
        />
      </div>
    );
  }

  const dish = getDish(variant);
  // Slides change between the two, so both places are CSS variables.
  const place = exploded ? "[transform:var(--open)]" : "[transform:var(--at)]";

  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <div className="grid h-full w-full place-items-center [container-type:size]">
        <div
          className={`relative aspect-square w-[min(100cqw,100cqh)] ${move} ${place}`}
          style={{ "--at": `scale(${dish.zoom ?? 1})`, "--open": "scale(1)" } as CSSProperties}
        >
          {dish.parts.map(({ part, at, open, width, rotate = 0, opacity }, index) => {
            return (
              <div
                key={index}
                className={`absolute inset-0 ${move} ${place}`}
                style={{ "--at": shift(at), "--open": shift(open) } as CSSProperties}
              >
                {/* Small files made for this size; there is nothing left to optimize. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={foodSrc(part)}
                  alt=""
                  draggable={false}
                  loading={eager ? "eager" : "lazy"}
                  decoding="async"
                  className="absolute left-1/2 top-1/2 h-auto max-w-none select-none"
                  style={{ width: `${width}%`, opacity, transform: `translate(-50%, -50%) rotate(${rotate}deg)` }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
