import { inspectHeic } from "./heic-container";
import { assertRasterSize } from "./raster";
import { resizeBitmap, type ResizeOptions } from "@/core/image-encode/advanced-resize";

export { inspectHeic };

export async function convertNativeHeic(file: File, options: ResizeOptions, signal: AbortSignal, report: (value: number) => void) {
  if (file.size > 25_000_000 || file.size < 16) throw new Error("Choose a HEIC file under 25 MB.");
  const { wide } = inspectHeic(await file.arrayBuffer());
  signal.throwIfAborted();
  const source = file.slice(0, file.size, "image/heic");
  const url = URL.createObjectURL(source);
  const image = new Image();
  const cancel = () => { image.removeAttribute("src"); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    image.src = url;
    await image.decode().catch(() => {
      signal.throwIfAborted();
      throw new Error("This browser could not decode this HEIC file. Try Safari on a supported Apple device or export JPEG from Photos.");
    });
    signal.throwIfAborted();
    assertRasterSize(image.naturalWidth, image.naturalHeight);
    // Drawing the decoded photo itself keeps its Display P3 colours and avoids a second full-size copy.
    if (wide) return await resizeBitmap(image, options, signal, report, true);
    const bitmap = await createImageBitmap(image);
    try {
      return await resizeBitmap(bitmap, options, signal, report);
    } finally {
      bitmap.close();
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
    URL.revokeObjectURL(url);
  }
}
