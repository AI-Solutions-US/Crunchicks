"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** A date and time in the viewer's time zone, which the server cannot know. */
export function LocalTime({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso)),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}
