import { resizePhoto, type ResizeOptions } from "@/core/image-encode/advanced-resize";

self.onmessage = async (event: MessageEvent<{ file: File; options: ResizeOptions }>) => {
  try {
    const result = await resizePhoto(event.data.file, event.data.options, undefined, (progress) => self.postMessage({ progress }));
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "The image could not be resized." });
  }
};
