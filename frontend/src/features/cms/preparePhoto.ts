/**
 * Turns a chosen file into the sizes the site serves, in the browser: no image
 * service to pay for, and a small upload from a phone. Drawing the photo again
 * also leaves out hidden data, such as where it was taken.
 */

/** Longest side of each size. A size larger than the photo is left out. */
const EDGES = [400, 800, 1600];
const MIN_EDGE = 300;
const MAX_FILE_BYTES = 40 * 1024 * 1024;
const QUALITY = 0.86;

export type PreparedPhoto = {
  /** Smallest first. */
  files: Blob[];
  width: number;
  height: number;
  /** Has see-through parts, as a cut-out does. */
  transparent: boolean;
  /** Made with AI, not photographed. */
  aiMade?: boolean;
};

/** A problem to show as it is. */
export class PhotoError extends Error {}

export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  if (file.size > MAX_FILE_BYTES) throw new PhotoError("This file is larger than 40 MB. Choose a smaller one.");

  let source: ImageBitmap;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("This browser cannot open the file. Save it as JPEG, PNG, or WebP and choose it again.");
  }

  try {
    const { width, height } = source;
    if (Math.min(width, height) < MIN_EDGE) {
      throw new PhotoError(`This photo is ${width} × ${height}. It needs at least ${MIN_EDGE} pixels on each side.`);
    }
    const longest = Math.max(width, height);
    const edges = [...new Set(EDGES.map((edge) => Math.min(edge, longest)))];
    const transparent = isTransparent(source);
    const files: Blob[] = [];
    for (const edge of edges) files.push(await encode(source, edge / longest, transparent));
    return { files, width, height, transparent };
  } finally {
    source.close();
  }
}

function draw(source: ImageBitmap, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("This browser cannot prepare photos. Try another one.");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return { canvas, context };
}

/** Ingredient cut-outs have no background, and JPEG cannot keep that. */
function isTransparent(source: ImageBitmap): boolean {
  const { data } = draw(source, 64, 64).context.getImageData(0, 0, 64, 64);
  for (let index = 3; index < data.length; index += 4) if (data[index] < 250) return true;
  return false;
}

async function encode(source: ImageBitmap, scale: number, transparent: boolean): Promise<Blob> {
  const { canvas } = draw(source, Math.round(source.width * scale), Math.round(source.height * scale));
  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  let blob = await toBlob("image/webp");
  // Safari cannot write WebP and answers with a large PNG instead.
  if (blob?.type !== "image/webp" && !transparent) blob = await toBlob("image/jpeg");
  if (!blob) throw new PhotoError("This photo could not be prepared. Try another one.");
  return blob;
}

export async function toBase64(blob: Blob): Promise<string> {
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return url.slice(url.indexOf(",") + 1);
}
