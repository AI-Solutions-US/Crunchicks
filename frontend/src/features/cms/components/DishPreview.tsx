import { useMemo, useState } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import { Button } from "@/src/components/ui/Button";
import { composeDish, type LiveDishInput } from "@/src/features/food-art/composeDish";
import { LiveDish } from "@/src/features/food-art/LiveDish";
import type { PhotoFile } from "@/src/lib/photo";

export type PreviewScreen = "phone" | "desktop";

/** The shape of the picture in the product window on each screen. */
const SHAPE: Record<PreviewScreen, string> = { phone: "aspect-[390/350] max-w-[390px]", desktop: "aspect-[768/350] max-w-[768px]" };

/** The picture in the product window, with an example of each choice. */
export function DishPreview({
  input,
  photo,
  screen,
  onScreen,
}: {
  input: LiveDishInput;
  /** The product's own photo, which covers the finished dish. */
  photo: PhotoFile[] | undefined;
  screen: PreviewScreen;
  onScreen: (screen: PreviewScreen) => void;
}) {
  const [apart, setApart] = useState(false);
  const dish = useMemo(() => composeDish(input), [input]);
  const open = apart && dish.comesApart;

  return (
    <div>
      <div className={`relative w-full overflow-hidden rounded-lg border border-border bg-cream ${SHAPE[screen]}`}>
        <LiveDish parts={dish.parts} exploded={open} note="" className="h-full w-full" />
        {photo && !open ? (
          <PhotoImage files={photo} sizes="48rem" className="absolute inset-0 h-full w-full bg-cream" fallback={null} />
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {dish.comesApart ? (
          <Button variant="secondary" aria-expanded={open} onClick={() => setApart(!open)}>
            {open ? "Put it together" : "Take apart"}
          </Button>
        ) : null}
        <div role="group" aria-label="Preview on" className="flex">
          {(["phone", "desktop"] as const).map((item) => (
            <Button key={item} variant="ghost" className={`px-3 ${screen === item ? "bg-surface" : "text-secondary"}`} aria-pressed={screen === item} onClick={() => onScreen(item)}>
              {item === "phone" ? "Phone" : "Desktop"}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
