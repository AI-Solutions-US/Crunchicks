import type { CSSProperties } from "react";
import { getDish } from "@/src/features/food-art/dishFor";

type FoodIllustrationProps = {
  /** A dish ID, or a demo name such as "sandwich". */
  variant?: string;
  className?: string;
  /** Shows the parts of the dish apart from each other. */
  exploded?: boolean;
  /** Takes the dish apart while the surrounding `group` is hovered or focused. */
  explodeOnHover?: boolean;
  /** Names the parts. Needs room beside the picture. */
  labels?: boolean;
  /** For pictures visible as soon as the page opens. */
  eager?: boolean;
};

const move =
  "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

function shift([x, y]: readonly [number, number]) {
  return `translate(${x - 50}%, ${y - 50}%)`;
}

/** A menu picture. Decorative: the name of the dish is always beside it. */
export function FoodIllustration({
  variant = "chicken",
  className = "",
  exploded = false,
  explodeOnHover = false,
  labels = false,
  eager = false,
}: FoodIllustrationProps) {
  const dish = getDish(variant);
  // Both places are CSS variables, so hovering needs no script.
  const place = exploded
    ? "[transform:var(--open)]"
    : `[transform:var(--at)] ${explodeOnHover ? "group-hover:[transform:var(--open)] group-focus-visible:[transform:var(--open)]" : ""}`;

  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <div className="grid h-full w-full place-items-center [container-type:size]">
        <div
          className={`relative aspect-square w-[min(100cqw,100cqh)] ${move} ${place}`}
          style={{ "--at": `scale(${dish.zoom ?? 1})`, "--open": "scale(1)" } as CSSProperties}
        >
          {dish.parts.map(({ part, label, at, open, width, rotate = 0, opacity }, index) => {
            const onLeft = open[0] < 50 || (open[0] === 50 && index % 2 === 1);
            return (
              <div
                key={index}
                className={`absolute inset-0 ${move} ${place}`}
                style={{ "--at": shift(at), "--open": shift(open) } as CSSProperties}
              >
                {/* Small files made for this size; there is nothing left to optimize. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/food/${part}.webp`}
                  alt=""
                  draggable={false}
                  loading={eager ? "eager" : "lazy"}
                  decoding="async"
                  className="absolute left-1/2 top-1/2 h-auto max-w-none select-none"
                  style={{ width: `${width}%`, opacity, transform: `translate(-50%, -50%) rotate(${rotate}deg)` }}
                />
                {labels && label ? (
                  <span
                    className={`absolute top-1/2 flex -translate-y-1/2 items-center gap-1 whitespace-nowrap text-xs font-bold text-primary transition-opacity duration-300 md:gap-2 md:text-sm ${
                      onLeft ? "flex-row-reverse" : ""
                    } ${exploded ? "opacity-100 delay-200" : "opacity-0"}`}
                    style={onLeft ? { right: `${50 + width / 2 + 1}%` } : { left: `${50 + width / 2 + 1}%` }}
                  >
                    <span className="h-px w-2 bg-primary/40 md:w-8" />
                    {label}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Whether taking the dish apart shows anything new. */
export function canExplode(variant: string): boolean {
  return getDish(variant).parts.some((part) => part.at[0] !== part.open[0] || part.at[1] !== part.open[1]);
}
