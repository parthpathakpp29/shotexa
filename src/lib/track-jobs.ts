import type { ToolId } from "@/config/tools";
import type { WorkspaceState } from "@/core/runtime/store";
import { startToolProcessing, type ToolOperation } from "./analytics";

/**
 * The work a visitor asks for in each tool, by the runtime job that does it. "own" means the tool
 * does not use the runtime's job list and calls startToolProcessing itself.
 *
 * Automatic work is left out on purpose: previews, overlap hints, stitch and page-break analysis,
 * alignment, metadata inspection, and the text checks that run inside a scan or an export.
 * A new tool does not compile until it is added here.
 */
export const TOOL_OPERATIONS: Record<ToolId, readonly ToolOperation[] | "own"> = {
  stitch: ["stitch-export"],
  combine: ["combine-export"],
  beautify: ["beautify-export"],
  compare: ["compare-export", "compare-text", "compare-report"],
  "safe-share": ["privacy-scan", "redaction-export"],
  blur: ["privacy-scan", "redaction-export"],
  "extract-text": ["ocr"],
  "structured-data": ["structured-data"],
  pdf: ["pdf-export"],
  // Its text extraction runs one job per screenshot, so the tool reports the whole pass itself.
  "searchable-pdf": ["pdf-export"],
  editor: ["editor-export"],
  annotate: ["annotate-export"],
  split: ["split-export"],
  compress: ["encode"],
  convert: ["encode"],
  metadata: ["metadata-clean"],
  "remove-background": ["background-remove", "background-export"],
  batch: ["batch"],
  "pdf-to-jpg": "own",
  "svg-to-png": "own",
  "image-resizer": "own",
  "compress-pdf": "own",
  "jpg-to-pdf": "own",
  "merge-pdf": "own",
  "qr-code-generator": "own",
  "qr-code-scanner": "own",
  "heic-to-jpg": "own",
};

type JobSource = { subscribe(listener: (state: WorkspaceState, previous: WorkspaceState) => void): () => void };

/** Reports each requested job once when it starts and once when it ends. `currentTool` is read at the start. */
export function trackRuntimeJobs(store: JobSource, currentTool: () => ToolId | undefined): () => void {
  const open = new Map<string, ReturnType<typeof startToolProcessing>>();
  return store.subscribe((state, previous) => {
    if (state.jobs === previous.jobs) return;
    for (const [id, job] of Object.entries(state.jobs)) {
      if (job === previous.jobs[id]) continue;
      const finish = open.get(id);
      if (job.status === "running") {
        if (finish) continue; // progress
        const tool = currentTool();
        const operations = tool && TOOL_OPERATIONS[tool];
        const operation = operations && operations !== "own" ? operations.find((kind) => kind === job.kind) : undefined;
        if (operation) open.set(id, startToolProcessing(operation));
        continue;
      }
      if (!finish) continue;
      open.delete(id);
      // A batch finishes even when every file in it failed.
      const nothingMade = job.kind === "batch" && !Object.values(state.batch.items).some((item) => item.status === "completed");
      finish(job.status === "done" ? (nothingMade ? "failed" : "completed") : job.status, job.error);
    }
    // Clearing the workspace drops its jobs without an ending.
    for (const [id, finish] of open) if (!state.jobs[id]) { open.delete(id); finish("cancelled"); }
  });
}
