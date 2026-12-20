"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";
import { useShortcutLabel } from "@/lib/use-shortcut-label";
import { useDropTarget, useWorkspaceContext } from "./workspace-provider";

/**
 * Primary input surface (homepage hero, tool landings). Paste works anywhere on the page
 * via the provider — the "Paste a screenshot" line is a hint, not a clipboard button.
 */
export function Uploader({ className, sample = true, multipleHint = "or drag and drop screenshots anywhere in this area", fileLabel = "screenshots" }: { className?: string; sample?: boolean; multipleHint?: string; fileLabel?: string }) {
  const { openPicker, loadSample } = useWorkspaceContext();
  const drop = useDropTarget();
  const paste = useShortcutLabel("V");
  const open = useShortcutLabel("O");
  const [loading, setLoading] = useState(false);
  return (
    <div
      {...drop.props}
      data-testid="dropzone"
      className={cn(
        "group relative rounded-xl border border-dashed border-line-strong bg-surface px-4 py-6 text-center shadow-sm transition-[background-color,border-color,box-shadow] duration-200 sm:px-8 sm:py-8",
        drop.over && "is-dragging border-accent bg-accent-soft shadow-accent",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="primary" size="lg" kbd={open} onClick={openPicker}>
          <ImagePlus aria-hidden />
          Choose {fileLabel}
        </Button>
        {sample && (
          <Button
            variant="secondary"
            size="lg"
            disabled={loading}
            aria-busy={loading}
            onClick={async () => {
              setLoading(true);
              try {
                await loadSample();
              } finally {
                setLoading(false);
              }
            }}
          >
            {loading && <Loader2 aria-hidden className="motion-safe:animate-spin" />}
            {loading ? "Opening samples…" : "Try sample screenshots"}
          </Button>
        )}
      </div>
      <p className="t-body-sm mt-4 text-ink-2 pointer-coarse:hidden">
        {drop.over ? `Drop to add your ${fileLabel}` : <>{multipleHint.replace(/^or\s+/i, "").replace(/^./, character => character.toUpperCase())}, or paste <Kbd>{paste}</Kbd></>}
      </p>
      <p className="t-mono mt-3 text-[12px] text-ink-3">
        <span aria-hidden className="mr-2 inline-block size-1.5 rounded-full bg-accent align-middle" />
        {SITE.trustLine}
      </p>
    </div>
  );
}
