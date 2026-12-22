import type { ResizedImage, ResizeOptions } from "./advanced-resize";

export async function resizeLocal(file: File, options: ResizeOptions, signal: AbortSignal, progress: (fraction: number) => void) {
  signal.throwIfAborted();
  if (typeof Worker !== "function" || typeof OffscreenCanvas !== "function") {
    const { resizePhoto } = await import("./advanced-resize");
    return resizePhoto(file, options, signal, progress);
  }
  const worker = new Worker(new URL("../../workers/resize.worker.ts", import.meta.url), { type: "module" });
  let cancel: () => void = () => {};
  try {
    return await new Promise<ResizedImage>((resolve, reject) => {
      cancel = () => reject(new DOMException("Processing cancelled.", "AbortError"));
      signal.addEventListener("abort", cancel, { once: true });
      worker.onerror = () => reject(new Error("The local image worker could not start. Reload the page and try again."));
      worker.onmessage = (event: MessageEvent<{ progress?: number; result?: ResizedImage; error?: string }>) => {
        const data = event.data;
        if (data.result) resolve(data.result);
        else if (data.error) reject(new Error(data.error));
        else if (data.progress !== undefined) progress(data.progress);
      };
      worker.postMessage({ file, options });
    });
  } finally {
    signal.removeEventListener("abort", cancel);
    worker.terminate();
  }
}
