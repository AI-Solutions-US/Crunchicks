"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { PhotoImage } from "@/src/components/shared/PhotoImage";
import type { LivePart } from "./composeDish";
import { foodSrc } from "./foodFile";

const LEAVE_MS = 300;

type LiveDishProps = {
  parts: LivePart[];
  /** Shows the parts of the main item apart from each other. */
  exploded: boolean;
  /** The last change, such as "Added Buffalo". */
  note: string;
  /** Covers the dish, but not the note. */
  cover?: ReactNode;
  className?: string;
};

/**
 * The dish as it is being ordered. A part that is chosen drops in, one that is
 * swapped or removed lifts off, and the others make room.
 */
export function LiveDish({ parts, exploded, note, cover, className = "" }: LiveDishProps) {
  const [shown, setShown] = useState(parts);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [leaving, setLeaving] = useState<LivePart[]>([]);

  if (shown !== parts) {
    const before = new Set(shown.map((part) => part.key));
    const now = new Set(parts.map((part) => part.key));
    setShown(parts);
    setFresh(new Set(parts.filter((part) => !before.has(part.key)).map((part) => part.key)));
    setLeaving(shown.filter((part) => !now.has(part.key)));
  }

  useEffect(() => {
    if (leaving.length === 0) return;
    const timer = setTimeout(() => setLeaving([]), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div className={`live-dish relative overflow-hidden ${className}`}>
      <div className="grid h-full w-full place-items-center" aria-hidden="true">
        <div className="live-dish-stage relative aspect-square" data-open={exploded}>
          {leaving.map((part) => (
            <Part key={`leaving ${part.key}`} part={part} exploded={exploded} motion="live-dish-leave" />
          ))}
          {parts.map((part, index) => (
            <Part
              key={part.key}
              part={part}
              exploded={exploded}
              motion={fresh.has(part.key) ? "live-dish-enter" : ""}
              // The top of the dish lifts off first.
              wait={Math.min(parts.length - index, 8) * 25}
            />
          ))}
        </div>
      </div>
      {cover}
      <p role="status" className="live-dish-note absolute bottom-2 right-3 text-xs font-bold text-white">
        {note ? (
          <span key={note} className="live-dish-note-text block rounded-full bg-primary px-3 py-1.5">
            {note}
          </span>
        ) : null}
      </p>
    </div>
  );
}

function Part({ part, exploded, motion, wait = 0 }: { part: LivePart; exploded: boolean; motion: string; wait?: number }) {
  const { at, open, wideAt, wideOpen, width, labelAt } = part;
  const style = {
    "--ax": at.x, "--ay": at.y, "--as": at.scale,
    "--ox": open.x, "--oy": open.y, "--os": open.scale,
    "--wax": wideAt.x, "--way": wideAt.y, "--was": wideAt.scale,
    "--wox": wideOpen.x, "--woy": wideOpen.y, "--wos": wideOpen.scale,
    "--turn": `${part.rotate}deg`,
    "--wait": `${wait}ms`,
  } as CSSProperties;
  const beside = `calc(50% + ${width / 2} * var(--s) * 1% + 1%)`;
  const isExtra = labelAt === "below";
  const picture = {
    className: "absolute left-1/2 top-1/2 h-auto max-w-none select-none",
    style: { width: `${width}%`, opacity: part.ghost ? 0.28 : part.opacity, filter: part.ghost ? "grayscale(1)" : undefined },
  };
  const drawing = (
    // Small files made for this size; there is nothing left to optimize.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={foodSrc(part.part)} alt="" draggable={false} decoding="async" {...picture} />
  );

  return (
    <div className="live-dish-part absolute inset-0" style={style}>
      <div className={`absolute inset-0 ${motion}`}>
        {part.photo ? <PhotoImage files={part.photo.files} sizes="20rem" eager fallback={drawing} {...picture} /> : drawing}
        {part.label ? (
          <span
            className={`live-dish-label absolute text-xs font-bold leading-tight ${part.ghost ? "text-secondary" : "text-primary"} ${
              isExtra
                ? "left-1/2 w-[4.75rem] -translate-x-1/2 text-center"
                : `top-1/2 flex -translate-y-1/2 w-max items-center gap-1 min-[1280px]:gap-2 min-[1280px]:text-sm ${labelAt === "left" ? "flex-row-reverse text-right" : ""} ${exploded ? "" : "opacity-0"}`
            }`}
            style={
              isExtra
                ? { top: `calc(50% + ${part.drop} * var(--s) * 1%)` }
                : labelAt === "left" ? { right: beside } : { left: beside }
            }
          >
            {isExtra ? null : <span className="h-px w-2 shrink-0 bg-primary/40 min-[1280px]:w-6" />}
            <span className={isExtra ? "" : "max-w-[min(21cqw,4.75rem)] min-[1280px]:max-w-[5.75rem]"}>{part.label}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}
