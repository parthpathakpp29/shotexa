import { describe, expect, it, vi } from "vitest";
import { BatchError, prepareBatch } from "@/core/pdf/batch-intake";

const files = ["good.pdf", "bad.pdf", "later.pdf"].map((name) => new File(["x"], name));
const open = () => new AbortController().signal;

describe("transactional batch intake", () => {
  it("returns every prepared file in selection order", async () => {
    expect(await prepareBatch(files, 0, open(), async (file, index) => `${index}:${file.name}`)).toEqual(["0:good.pdf", "1:bad.pdf", "2:later.pdf"]);
  });

  it("refuses the whole selection, names the failing file and stops there", async () => {
    const prepare = vi.fn(async (file: File) => { if (file.name === "bad.pdf") throw new Error("This file does not have a valid PDF header."); });
    await expect(prepareBatch(files, 3, open(), prepare)).rejects.toThrow(
      "Could not add “bad.pdf” (file 2 of 3). This file does not have a valid PDF header. No new files were added. Your existing pages are unchanged.");
    expect(prepare).toHaveBeenCalledTimes(2);
  });

  it("omits the position for one file and existing pages for an empty workspace", async () => {
    await expect(prepareBatch([files[1]], 0, open(), async () => { throw new Error("Damaged."); })).rejects.toThrow(/^Could not add “bad.pdf”. Damaged. No new files were added.$/);
  });

  it("does not blame a file for a workspace limit or a layout setting", async () => {
    await expect(prepareBatch(files, 1, open(), async () => { throw new BatchError("Too many pages."); })).rejects.toThrow(/^Too many pages. No new files were added. Your existing/);
    const prepare = vi.fn();
    await expect(prepareBatch(files, 0, open(), prepare, () => { throw new Error("Choose up to 2 files."); })).rejects.toThrow(/^Choose up to 2 files. No new files/);
    expect(prepare).not.toHaveBeenCalled();
  });

  it("reports cancellation as cancellation", async () => {
    const controller = new AbortController();
    const failed = prepareBatch(files, 0, controller.signal, async () => { controller.abort(); throw new Error("Damaged."); });
    await expect(failed).rejects.toMatchObject({ name: "AbortError" });
  });
});
