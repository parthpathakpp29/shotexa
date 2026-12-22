import { readImageSize } from "@/core/image/image-size";
import { sniffImageType } from "@/core/image/validate";
import { assertRasterSize } from "@/core/conversion/raster";

export const MAX_PHOTO_BYTES = 30_000_000;
export const PHOTO_ACCEPT = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

export async function inspectPhoto(file: Blob) {
  if (!file.size || file.size > MAX_PHOTO_BYTES) throw new Error("Choose an image under 30 MB.");
  const kind = sniffImageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!kind) throw new Error("Choose a JPEG, PNG or WebP image.");
  const size = await readImageSize(file);
  if (!size) throw new Error("This image has an invalid or unsupported header.");
  assertRasterSize(size.width, size.height);
  return size;
}

export async function decodePhoto(file: Blob) {
  await inspectPhoto(file);
  try {
    // The decoder applies the embedded orientation once. Downstream geometry uses this result.
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This image could not be decoded. Try exporting a fresh copy.");
  }
}
