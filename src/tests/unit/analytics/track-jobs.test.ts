import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { TOOL_LIST, type ToolId } from "@/config/tools";
import type { Job } from "@/core/runtime/types";
import { createWorkspaceStore } from "@/core/runtime/store";
import { ANALYTICS_EVENTS, configureAnalytics, failureReason, RETIRED_ANALYTICS_EVENTS, startToolProcessing, toolForPath, trackAnalyticsEvent } from "@/lib/analytics";
import { TOOL_OPERATIONS, trackRuntimeJobs } from "@/lib/track-jobs";

let browser: { location: { origin: string; pathname: string }; localStorage: object; dataLayer: IArguments[]; [key: string]: unknown };
const sent = () => browser.dataLayer.filter((entry) => entry[0] === "event").map((entry) => [entry[1], entry[2]] as [string, Record<string, string>]);
const names = () => sent().map(([name]) => name.replace("tool_processing_", ""));

beforeEach(() => {
  const values = new Map([["shotexa.analytics-consent.v1", "accepted"]]);
  browser = { location: { origin: "https://shotexa.com", pathname: "/screenshot-editor" }, localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) }, dataLayer: [] };
  vi.stubGlobal("window", browser);
  configureAnalytics("/screenshot-editor");
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

function jobs(tool: ToolId | undefined) {
  const store = createWorkspaceStore();
  let current = tool;
  const stop = trackRuntimeJobs(store, () => current);
  const set = (kind: string, status: Job["status"], extra: Partial<Job> = {}) => store.getState().upsertJob({ id: `${kind}:1`, kind, status, progress: null, ...extra } as Job);
  return { store, set, stop, leaveTo: (next: ToolId | undefined) => { current = next; } };
}

describe("tool processing events", () => {
  it("covers all 27 tools and the six converter pages", () => {
    expect(TOOL_LIST).toHaveLength(27);
    expect(Object.keys(TOOL_OPERATIONS).sort()).toEqual(TOOL_LIST.map((tool) => tool.id).sort());
    for (const tool of TOOL_LIST) expect(toolForPath(tool.route)).toBe(tool.id);
    expect(FORMAT_CONVERSION_LIST.map((item) => toolForPath(`/${item.id}`))).toEqual(FORMAT_CONVERSION_LIST.map((item) => ({ pdf: "pdf-to-jpg", svg: "svg-to-png", raster: "convert" })[item.engine]));
    expect(toolForPath("/")).toBeUndefined();
    expect(toolForPath("/workflows")).toBeUndefined();
  });

  it("reports each kind of work a tool offers exactly once from start to finish", () => {
    for (const [tool, operations] of Object.entries(TOOL_OPERATIONS)) {
      if (operations === "own") continue;
      for (const kind of operations) {
        browser.dataLayer = [];
        const { set } = jobs(tool as ToolId);
        if (kind === "batch") continue;
        set(kind, "running"); set(kind, "running", { progress: 0.5 }); set(kind, "done"); set(kind, "done");
        expect(names(), `${tool} ${kind}`).toEqual(["started", "completed"]);
        expect(sent()[0][1].operation).toBe(kind);
      }
    }
  });

  it("ignores automatic work, checks inside other work, and pages without a tool", () => {
    const stitch = jobs("stitch");
    for (const kind of ["preview", "overlap-check", "stitch-analyse"]) { stitch.set(kind, "running"); stitch.set(kind, "done"); }
    const share = jobs("safe-share");
    share.set("ocr", "running"); share.set("ocr", "done");
    const workflow = jobs(undefined);
    workflow.set("encode", "running"); workflow.set("encode", "done");
    expect(sent()).toEqual([]);
  });

  it("separates failed and cancelled work, and reports a retry as a new attempt", () => {
    const { set } = jobs("extract-text");
    set("ocr", "running"); set("ocr", "failed", { error: "OCR_OUT_OF_MEMORY" });
    set("ocr", "running"); set("ocr", "cancelled", { error: "OCR_CANCELLED" });
    set("ocr", "running"); set("ocr", "done");
    expect(names()).toEqual(["started", "failed", "started", "cancelled", "started", "completed"]);
    expect(sent()[1][1].reason).toBe("too_large");
    expect(sent()[3][1]).not.toHaveProperty("reason");
    expect(JSON.stringify(browser.dataLayer)).not.toContain("OCR_");
  });

  it("does not call a batch complete when every file failed", () => {
    const { store, set } = jobs("batch");
    set("batch", "running"); store.getState().setBatchItem("a", { status: "failed" }); set("batch", "done");
    set("batch", "running"); store.getState().setBatchItem("b", { status: "completed" }); set("batch", "done");
    expect(names()).toEqual(["started", "failed", "started", "completed"]);
  });

  it("ends abandoned work once, and credits an ending to the page where it began", () => {
    const { store, set, leaveTo } = jobs("editor");
    set("editor-export", "running");
    store.getState().clear();
    set("editor-export", "running");
    browser.location.pathname = "/annotate-screenshot"; leaveTo("annotate");
    set("editor-export", "done");
    expect(names()).toEqual(["started", "cancelled", "started", "completed"]);
    expect(sent()[3][1].tool_id).toBe("editor");
  });

  it("never sends an ending without its start, or two endings", () => {
    const values = browser.localStorage as { setItem(key: string, value: string): void };
    values.setItem("shotexa.analytics-consent.v1", "rejected");
    const early = startToolProcessing();
    values.setItem("shotexa.analytics-consent.v1", "accepted");
    early("completed");
    expect(sent()).toEqual([]);
    const finish = startToolProcessing();
    finish("completed"); finish("failed"); finish("cancelled");
    expect(names()).toEqual(["started", "completed"]);
  });

  it("sends rough durations only", () => {
    vi.useFakeTimers();
    for (const wait of [1_999, 2_000, 10_001]) { const finish = startToolProcessing(); vi.advanceTimersByTime(wait); finish("completed"); }
    expect(sent().filter(([name]) => name === "tool_processing_completed").map(([, value]) => value.duration)).toEqual(["under_2s", "2_to_10s", "over_10s"]);
  });
});

describe("event vocabulary", () => {
  it("drops anything that is not on a fixed list, even if a caller passes it", () => {
    trackAnalyticsEvent("tool_file_added", { operation: "secret.png", reason: "my text", duration: "1234 ms", from_tool: "https://x.test/?q=1", filename: "secret.png" } as never);
    expect(sent()).toEqual([["tool_file_added", { page_location: "https://shotexa.com/screenshot-editor", page_referrer: "", tool_id: "editor" }]]);
    trackAnalyticsEvent("tool_file_added", {}, "/private/secret-123");
    for (const retired of RETIRED_ANALYTICS_EVENTS) trackAnalyticsEvent(retired as never);
    expect(sent()).toHaveLength(1);
    expect(RETIRED_ANALYTICS_EVENTS.some((name) => (ANALYTICS_EVENTS as readonly string[]).includes(name))).toBe(false);
  });

  it("keeps free text out of failure reasons", () => {
    expect(["PDF_TOO_LARGE", "DECODE_FAILED", "OCR_LOAD_FAILED", "REDACTION_VERIFY_FAILED", "Could not read passport.png"].map((code) => failureReason({ code }))).toEqual(["too_large", "unsupported_file", "engine_load", "verification", "other"]);
    expect(failureReason(new Error("passport.png"))).toBe("other");
  });
});

it("every place that copies a result reports it, and no code sends a retired event", () => {
  const files = readdirSync("src/components", { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".tsx"));
  const copying: string[] = [];
  for (const name of files) {
    const source = readFileSync(join("src/components", name), "utf8");
    for (const retired of RETIRED_ANALYTICS_EVENTS) expect(source, name).not.toContain(`"${retired}"`);
    if (!/navigator\.clipboard\.write/.test(source)) continue;
    copying.push(name);
    expect(source, name).toContain('trackAnalyticsEvent("tool_result_copied")');
  }
  expect(copying.length).toBeGreaterThanOrEqual(8);
});
