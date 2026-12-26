/** Asks for a new picture and gets it ready to save, in the browser. */

import { cutOut, frame } from "./cutOut";
import { PhotoError, preparePhoto, toBase64, type PreparedPhoto } from "./preparePhoto";
import { requestPicture } from "./services/pictureService";
import type { PictureRequest } from "./types/pictures.types";

/** The service takes guides smaller than 512 pixels. */
const MAX_GUIDE_EDGE = 511;
const MIN_EDGE = 300;

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("This browser cannot prepare photos. Try another one.");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

/** A picture to stay true to, small enough to send. */
export async function prepareGuide(file: Blob): Promise<string> {
  let source: ImageBitmap;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("This browser cannot open the file. Save it as JPEG, PNG, or WebP and choose it again.");
  }
  const scale = Math.min(1, MAX_GUIDE_EDGE / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const { canvas, context } = canvasOf(width, height);
  context.fillStyle = "white";
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0, width, height);
  source.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new PhotoError("This photo could not be prepared. Try another one.");
  return toBase64(blob);
}

/** The picture without its blue background, cropped to the food. */
async function withoutBackground(picture: Blob): Promise<Blob> {
  const source = await createImageBitmap(picture);
  const { canvas, context } = canvasOf(source.width, source.height);
  context.drawImage(source, 0, 0);
  source.close();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const box = cutOut(pixels);
  if (!box) throw new PhotoError("The new picture has no plain background, so it cannot be a layer. Make another one.");
  context.putImageData(pixels, 0, 0);
  const part = frame(box, MIN_EDGE);
  const result = canvasOf(part.width, part.height);
  result.context.drawImage(canvas, -part.x, -part.y);
  const blob = await new Promise<Blob | null>((resolve) => result.canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new PhotoError("This photo could not be prepared. Try another one.");
  return blob;
}

/** Nothing is saved here. Each call counts against today's limit. */
export async function makePicture(request: PictureRequest): Promise<{ photo: PreparedPhoto; leftToday: number }> {
  const { image, contentType, leftToday } = await requestPicture(request);
  const bytes = Uint8Array.from(atob(image), (character) => character.charCodeAt(0));
  const picture = new Blob([bytes], { type: contentType });
  const photo = await preparePhoto(request.subject === "dish" ? picture : await withoutBackground(picture));
  return { photo: { ...photo, aiMade: true }, leftToday };
}
