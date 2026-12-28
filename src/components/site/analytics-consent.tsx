"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Analytics as VercelAnalytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { Button } from "@/components/ui/button";
import { analyticsPreference, configureAnalytics, disableAnalytics, GA_MEASUREMENT_ID, saveAnalyticsPreference, saveVercelAnalyticsEnabled, safeAnalyticsPath, safeAnalyticsUrl, safeVercelReferrer, toolForPath, trackAnalyticsEvent, trackPageView, vercelAnalyticsEnabled, type AnalyticsPreference } from "@/lib/analytics";

const PREFERENCES_EVENT = "shotexa:analytics-preferences";
const PREFERENCE_CHANGED_EVENT = "shotexa:analytics-preference-changed";

function subscribeToPreference(listener: () => void) {
  window.addEventListener(PREFERENCE_CHANGED_EVENT, listener);
  return () => window.removeEventListener(PREFERENCE_CHANGED_EVENT, listener);
}

function filterVercelAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  if (!vercelAnalyticsEnabled() || !safeVercelReferrer(document.referrer)) return null;
  const url = safeAnalyticsUrl(event.url);
  return url ? { ...event, url } : null;
}

export function AnalyticsPreferencesButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(PREFERENCES_EVENT))} className="t-body-sm inline-flex min-h-10 items-center text-white/65 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-h-0">Analytics choices</button>;
}

export function AnalyticsConsent({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  // Read the local choice at hydration without waiting for analytics initialization.
  const preference = useSyncExternalStore<AnalyticsPreference | "loading">(
    subscribeToPreference,
    analyticsPreference,
    () => "loading",
  );
  const [vercelEnabled, setVercelEnabled] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const lastPage = useRef<string | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = analyticsPreference();
      if (enabled && saved === "accepted") configureAnalytics(window.location.pathname);
      setVercelEnabled(enabled && vercelAnalyticsEnabled(saved));
    }, 0);
    const open = () => setSettingsOpen(true);
    // Every download goes through a link to a local Blob, so watching for those covers all tools,
    // including new ones. Saving twelve pieces from one press is one export: files that follow
    // within seconds, with no new press or key in between, belong to the first.
    let action = 0;
    let last = { action: -1, at: 0 };
    const onAction = (event: Event) => { if (event.isTrusted) action++; };
    const onDownload = (event: MouseEvent) => {
      onAction(event);
      const link = event.target;
      if (!(link instanceof HTMLAnchorElement) || !link.hasAttribute("download") || !link.href.startsWith("blob:") || link.dataset.analyticsIgnore === "true") return;
      const now = Date.now();
      const sameExport = last.action === action && now - last.at < 3_000;
      last = { action, at: now };
      if (!sameExport) trackAnalyticsEvent("tool_result_downloaded");
    };
    window.addEventListener(PREFERENCES_EVENT, open);
    document.addEventListener("click", onDownload, true);
    document.addEventListener("keydown", onAction, true);
    return () => { window.clearTimeout(timer); window.removeEventListener(PREFERENCES_EVENT, open); document.removeEventListener("click", onDownload, true); document.removeEventListener("keydown", onAction, true); };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || preference !== "accepted" || !ready) { lastPage.current = null; return; }
    const path = safeAnalyticsPath(pathname);
    if (!path || lastPage.current === path) return;
    const previousTool = lastPage.current ? toolForPath(lastPage.current) : undefined;
    lastPage.current = path;
    trackPageView(path);
    const tool = toolForPath(path);
    if (!tool) return;
    trackAnalyticsEvent("tool_page_viewed", {}, path);
    if (previousTool && previousTool !== tool) trackAnalyticsEvent("tool_transition", { from_tool: previousTool }, path);
  }, [enabled, preference, ready, pathname]);

  // Safari ignores scroll-padding when focus moves, so lift a focused control clear of the panel here.
  const panelOpen = enabled && (preference === null || settingsOpen);
  useEffect(() => {
    if (!panelOpen) return;
    const reveal = (event: FocusEvent) => {
      const target = event.target;
      requestAnimationFrame(() => {
        const panel = panelRef.current;
        if (!panel || !(target instanceof Element) || panel.contains(target) || !target.matches(":focus-visible")) return;
        // Fixed bars and dialogs do not move with the page, and the panel already sits clear of them.
        if (target.closest("[data-action-bar], [role=dialog]")) return;
        const hidden = target.getBoundingClientRect().bottom + 12 - panel.getBoundingClientRect().top;
        if (hidden > 0) window.scrollBy(0, hidden);
      });
    };
    document.addEventListener("focusin", reveal);
    return () => document.removeEventListener("focusin", reveal);
  }, [panelOpen]);

  if (!enabled) return null;

  function choose(value: Exclude<AnalyticsPreference, null>) {
    const previous = analyticsPreference();
    const keepVercelEnabled = vercelAnalyticsEnabled(previous);
    if (!saveAnalyticsPreference(value)) { setStorageError(true); return; }
    saveVercelAnalyticsEnabled(keepVercelEnabled);
    setStorageError(false);
    setSettingsOpen(false);
    if (value === "rejected" && previous === "accepted") {
      disableAnalytics();
      window.location.reload();
      return;
    }
    if (value === "accepted") configureAnalytics(window.location.pathname);
    window.dispatchEvent(new Event(PREFERENCE_CHANGED_EVENT));
  }

  return <>
    {vercelEnabled && <VercelAnalytics beforeSend={filterVercelAnalyticsEvent} />}
    {preference === "accepted" && <Script
      id="shotexa-ga4"
      src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
      strategy="lazyOnload"
      onReady={() => { if (configureAnalytics(window.location.pathname)) setReady(true); }}
    />}
    {panelOpen && <section ref={panelRef} role="region" aria-label="Analytics choices" data-analytics-panel className="fixed inset-x-0 bottom-0 z-40 max-h-[90dvh] overflow-y-auto overscroll-contain border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-md sm:inset-x-4 sm:bottom-4 sm:mx-auto sm:max-w-2xl sm:rounded-xl sm:border sm:p-5">
      <div className="mx-auto max-w-2xl">
        {/* Phones keep the heading for screen readers only: the region is already labelled and the space belongs to the page. */}
        <h2 className="font-display text-xl text-ink max-sm:sr-only">Analytics choices</h2>
        <p className="text-[13px] leading-[1.45] text-ink-2 sm:mt-2 sm:text-sm">Google Analytics is optional and uses cookies. Vercel Analytics counts visits without them. Files stay on your device. <Link href="/privacy" className="font-medium text-accent-ink underline underline-offset-2">Privacy details</Link></p>
        {storageError && <p role="alert" className="mt-1 text-sm text-error">This browser cannot save your Google Analytics choice, so Google Analytics stays off.</p>}
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-4 sm:gap-3">
          <Button variant="secondary" className="min-h-11 w-full whitespace-normal px-2 text-sm leading-tight" onClick={() => choose("rejected")}>Reject Google Analytics</Button>
          <Button variant="secondary" className="min-h-11 w-full whitespace-normal px-2 text-sm leading-tight" onClick={() => choose("accepted")}>Accept Google Analytics</Button>
        </div>
      </div>
    </section>}
  </>;
}
