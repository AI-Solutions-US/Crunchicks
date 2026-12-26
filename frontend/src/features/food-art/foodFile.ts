/** Browsers keep these files for a week. Raise it when a picture is replaced. */
const VERSION = 2;

/** The address of a picture in `public/food`, such as "tender" or "dishes/tenders". */
export function foodSrc(name: string): string {
  return `/food/${name}.webp?v=${VERSION}`;
}
