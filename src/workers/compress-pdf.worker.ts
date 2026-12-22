import { compressLocalDocument, type CompressionOptions } from "@/core/pdf/compress-document";

self.onmessage = async (event: MessageEvent<{ file: File; options: CompressionOptions }>) => {
  try {
    const { file, options } = event.data;
    const result = await compressLocalDocument(file, options, undefined, (progress) => self.postMessage({ progress }));
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : "PDF compression failed." });
  }
};
