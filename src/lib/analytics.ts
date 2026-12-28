import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { sitemapPaths } from "@/config/routes";
import { toolByRoute, TOOLS, type ToolId } from "@/config/tools";

export const GA_MEASUREMENT_ID = "G-912D4G6Z2B";
export const ANALYTICS_PREFERENCE_KEY = "shotexa.analytics-consent.v1";
export const VERCEL_ANALYTICS_OPT_OUT_KEY = "shotexa.vercel-analytics-opt-out.v1";

export type AnalyticsPreference = "accepted" | "rejected" | null;
/**
 * One name, one meaning. Google keeps every event under the name it was sent with, so an event whose
 * meaning changes gets a new name and the old one is retired, never reused.
 */
export const ANALYTICS_EVENTS = [
  "tool_page_viewed", // a tool page was opened. Says nothing about use
  "tool_file_added", // the visitor's own files were accepted (never samples or Shotexa results)
  "tool_processing_started", // the visitor asked for a result
  "tool_processing_completed", // ...and exactly one of these three follows, unless they left first
  "tool_processing_failed",
  "tool_processing_cancelled",
  "tool_result_downloaded", // one per export action, however many files it saves
  "tool_result_copied", // a result reached the clipboard
  "tool_transition", // went straight from one tool to a different one
  "workflow_completed", // unchanged since October 2026
  "batch_started", // unchanged since V3
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];
/** Historical data only. tool_opened meant "page viewed", and export_completed counted every file. */
export const RETIRED_ANALYTICS_EVENTS = ["tool_opened", "upload_completed", "export_completed", "processing_started", "processing_completed", "processing_failed", "related_tool_opened"] as const;

const OPERATIONS = ["stitch-export", "combine-export", "editor-export", "annotate-export", "split-export", "encode", "beautify-export", "compare-export", "compare-text", "compare-report", "batch", "redaction-export", "metadata-clean", "ocr", "structured-data", "privacy-scan", "background-remove", "background-export", "pdf-export", "camera-scan"] as const;
export type ToolOperation = (typeof OPERATIONS)[number];
const FAILURE_REASONS = ["too_large", "unsupported_file", "engine_load", "verification", "other"] as const;
export type FailureReason = (typeof FAILURE_REASONS)[number];
const DURATIONS = ["under_2s", "2_to_10s", "over_10s"] as const;
/** The only extra values an event may carry. Each comes from a fixed list; free text cannot get through. */
interface EventDetails { operation?: ToolOperation; reason?: FailureReason; duration?: (typeof DURATIONS)[number]; from_tool?: ToolId }

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    __shotexaGaConfigured?: boolean;
  }
}

const allowedPaths = new Set(sitemapPaths());

export function analyticsPreference(): AnalyticsPreference {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(ANALYTICS_PREFERENCE_KEY);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

export function saveAnalyticsPreference(value: Exclude<AnalyticsPreference, null>): boolean {
  try {
    window.localStorage.setItem(ANALYTICS_PREFERENCE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

/** Preserve a rejection saved when the old control covered both services. */
export function vercelAnalyticsEnabled(previousGoogleChoice?: AnalyticsPreference): boolean {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem(VERCEL_ANALYTICS_OPT_OUT_KEY);
    if (saved === null && previousGoogleChoice === "rejected") {
      window.localStorage.setItem(VERCEL_ANALYTICS_OPT_OUT_KEY, "true");
      return false;
    }
    return saved !== "true";
  } catch {
    return false;
  }
}

export function saveVercelAnalyticsEnabled(enabled: boolean): boolean {
  try {
    window.localStorage.setItem(VERCEL_ANALYTICS_OPT_OUT_KEY, enabled ? "false" : "true");
    return true;
  } catch {
    return false;
  }
}

/** Only known public paths reach GA. Query strings, hashes and arbitrary user paths never do. */
export function safeAnalyticsPath(pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return allowedPaths.has(path) ? path : null;
}

export function safeAnalyticsUrl(url: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol) || parsed.origin !== window.location.origin) return null;
    const path = safeAnalyticsPath(parsed.pathname);
    return path ? `${window.location.origin}${path}` : null;
  } catch {
    return null;
  }
}

/** The SDK sends document.referrer separately from beforeSend's URL field. */
export function safeVercelReferrer(referrer: string): boolean {
  if (!referrer) return true;
  if (typeof window === "undefined") return false;
  try {
    const parsed = new URL(referrer);
    if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) return false;
    return parsed.origin === window.location.origin ? safeAnalyticsPath(parsed.pathname) !== null : parsed.pathname === "/";
  } catch {
    return false;
  }
}

export function configureAnalytics(pathname: string): boolean {
  const path = safeAnalyticsPath(pathname);
  if (analyticsPreference() !== "accepted" || !path) return false;
  if (window.__shotexaGaConfigured) return true;
  window.dataLayer ??= [];
  // gtag.js consumes the standard Arguments queue entries, not arrays of parameters.
  window.gtag = function gtag() {
    // gtag.js requires the native Arguments object, so rest parameters cannot replace this.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("set", { page_location: `${window.location.origin}${path}`, page_referrer: "" });
  window.gtag("config", GA_MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: `${window.location.origin}${path}`,
    page_referrer: "",
  });
  window.__shotexaGaConfigured = true;
  return true;
}

export function trackPageView(pathname: string): void {
  const path = safeAnalyticsPath(pathname);
  if (!path || analyticsPreference() !== "accepted" || !window.__shotexaGaConfigured) return;
  window.gtag?.("set", { page_location: `${window.location.origin}${path}`, page_referrer: "" });
  window.gtag?.("event", "page_view", {
    page_location: `${window.location.origin}${path}`,
    page_path: path,
    page_referrer: "",
  });
}

/** The tool behind a public path. The six converter pages belong to the tool that does their work. */
export function toolForPath(pathname: string): ToolId | undefined {
  const tool = toolByRoute(pathname);
  if (tool) return tool.id;
  const engine = FORMAT_CONVERSION_LIST.find((conversion) => `/${conversion.id}` === pathname)?.engine;
  return engine && ({ pdf: "pdf-to-jpg", svg: "svg-to-png", raster: "convert" } as const)[engine];
}

const listed = <T extends string>(list: readonly T[], value: T | undefined) => value !== undefined && list.includes(value);

/**
 * Returns whether the event was sent. `pathname` is the page the action began on, which may differ
 * from the current one. No caller supplied strings or file data are forwarded: every value is
 * checked against a fixed list here, whatever its type says.
 */
export function trackAnalyticsEvent(event: AnalyticsEvent, details: EventDetails = {}, pathname?: string): boolean {
  if (typeof window === "undefined" || analyticsPreference() !== "accepted" || !window.__shotexaGaConfigured) return false;
  if (!ANALYTICS_EVENTS.includes(event)) return false;
  const path = safeAnalyticsPath(pathname ?? window.location.pathname);
  if (!path) return false;
  const tool = toolForPath(path);
  const params: Record<string, string> = { page_location: `${window.location.origin}${path}`, page_referrer: "" };
  if (tool) params.tool_id = tool;
  if (listed(OPERATIONS, details.operation)) params.operation = details.operation!;
  if (listed(FAILURE_REASONS, details.reason)) params.reason = details.reason!;
  if (listed(DURATIONS, details.duration)) params.duration = details.duration!;
  if (details.from_tool && Object.hasOwn(TOOLS, details.from_tool)) params.from_tool = details.from_tool;
  window.gtag?.("event", event, params);
  return true;
}

/** Reduces an internal error code to one of a few categories. The code itself is never sent. */
export function failureReason(error: unknown): FailureReason {
  const code = typeof error === "string" ? error : (error as { code?: unknown } | null)?.code;
  if (typeof code !== "string") return "other";
  if (/MEMORY|TOO_LARGE|TOO_MANY|LIMIT/.test(code)) return "too_large";
  if (/DECODE|UNSUPPORTED|UNREADABLE|INVALID_IMAGE/.test(code)) return "unsupported_file";
  if (/LOAD|WORKER|ENGINE/.test(code)) return "engine_load";
  return /VERIFY|VERIFICATION/.test(code) ? "verification" : "other";
}

export type ProcessingOutcome = "completed" | "failed" | "cancelled";
/**
 * Follows one requested piece of work. The returned function reports how it ended: the first call
 * counts, and only if the start was sent, so endings can never outnumber starts.
 */
export function startToolProcessing(operation?: ToolOperation): (outcome: ProcessingOutcome, error?: unknown) => void {
  const pathname = typeof window === "undefined" ? "" : window.location.pathname;
  const began = Date.now();
  let open = trackAnalyticsEvent("tool_processing_started", { operation }, pathname);
  return (outcome, error) => {
    if (!open) return;
    open = false;
    const elapsed = Date.now() - began;
    trackAnalyticsEvent(`tool_processing_${outcome}`, {
      operation,
      duration: elapsed < 2_000 ? "under_2s" : elapsed <= 10_000 ? "2_to_10s" : "over_10s",
      ...(outcome === "failed" && { reason: failureReason(error) }),
    }, pathname);
  };
}

export function disableAnalytics(): void {
  if (typeof window !== "undefined") {
    (window as unknown as Record<string, boolean>)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  }
}
