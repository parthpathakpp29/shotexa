import type { ReactNode } from "react";

export function ScrollTable({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-2 text-sm text-ink-2 min-[688px]:hidden">Scroll sideways to see all columns.</p>
      <div role="region" aria-label={label} tabIndex={0} className="min-w-0 overflow-x-auto rounded-xl border border-line bg-surface">
        {children}
      </div>
    </div>
  );
}
