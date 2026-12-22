"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { Logo, ToolIcon } from "@/components/brand";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { TOOL_GROUPS, TOOLS, toolByRoute } from "@/config/tools";
import { cn } from "@/lib/cn";
import { useShortcutLabel } from "@/lib/use-shortcut-label";

const NAV = [
  { href: "/design-studio", label: "Design Studio" },
  { href: "/wedding-invitation-maker", label: "Wedding Studio" },
  { href: "/workflows", label: "Workflows" },
  { href: "/alternatives", label: "Alternatives" },
  { href: "/privacy", label: "Privacy" },
  { href: "/tools", label: "All tools" },
];

const navItem = "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium leading-tight text-ink-2 hover:bg-surface-2 hover:text-ink data-[active=true]:bg-accent-soft data-[active=true]:text-accent-ink";

function ToolGroups({ pathname, close }: { pathname: string; close: () => void }) {
  return TOOL_GROUPS.map(group => (
    <div key={group.id}>
      <p className="t-micro mb-1 px-2 text-accent-ink">{group.label}</p>
      <ul>
        {group.tools.map(id => (
          <li key={id}>
            <Link href={TOOLS[id].route} aria-current={pathname === TOOLS[id].route ? "page" : undefined}
              onClick={close} prefetch={false} className="flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-sm leading-snug hover:bg-surface-2 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-ink">
              <ToolIcon name={TOOLS[id].icon} className="size-4 shrink-0 text-accent" />
              {TOOLS[id].name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));
}

function ToolsMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const active = Boolean(toolByRoute(pathname));

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 64rem)");
    const onResize = () => { if (!desktop.matches) setOpen(false); };
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    desktop.addEventListener("change", onResize);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      desktop.removeEventListener("change", onResize);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={root} className="relative flex items-center"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (!open || event.key !== "Escape") return;
        event.stopPropagation();
        trigger.current?.focus();
        setOpen(false);
      }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="site-tools" data-active={open || active}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setOpen(!open); }} className={navItem}>
        Tools <ChevronDown aria-hidden className={cn("size-3.5", open && "rotate-180")} />
      </button>
      <div id="site-tools" hidden={!open} className="absolute left-0 top-full z-40 mt-2 max-h-[calc(100dvh-5rem)] w-[46rem] overflow-y-auto overscroll-contain whitespace-normal rounded-xl border border-line bg-surface p-4 shadow-md">
        {open && <>
          <div className="grid grid-cols-3 gap-4">
            <ToolGroups pathname={pathname} close={() => setOpen(false)} />
          </div>
          <Link href="/tools" onClick={() => setOpen(false)} className="mt-3 flex min-h-11 items-center justify-between rounded-md border border-line bg-surface-3 px-3 text-sm font-medium text-accent-ink hover:border-accent-line">
            Explore all tools <ArrowRight aria-hidden className="size-4" />
          </Link>
        </>}
      </div>
    </div>
  );
}

type SiteHeaderProps = {
  onChoose?: () => void;
  hidePrimary?: boolean;
  className?: string;
  primaryAction?: { href: string; label: string };
  section?: "/design-studio" | "/wedding-invitation-maker";
};

export function SiteHeader({ onChoose, hidePrimary, className, primaryAction, section }: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const openKey = useShortcutLabel("O");

  useEffect(() => {
    if (!open) return;
    const desktop = matchMedia("(min-width: 64rem)");
    const onResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, [open]);

  const isActive = (href: string) => pathname === href || section === href || pathname.startsWith(`${href}/`);
  const actionClasses = "min-h-11 whitespace-nowrap";

  return (
    <>
      <header className={cn("sticky top-0 z-30 border-b border-line bg-page/95 backdrop-blur", className)}>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-md focus:bg-dark focus:px-4 focus:py-3 focus:text-white"
          onClick={event => {
            const main = document.querySelector("main");
            if (!main) return;
            main.tabIndex = -1;
            main.focus({ preventScroll: true });
            main.scrollIntoView({ block: "start" });
            event.preventDefault();
          }}>Skip to content</a>
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:px-6 xl:gap-6">
          <Logo className="min-h-11 shrink-0 md:min-h-11" />
          <nav aria-label="Main" className="hidden shrink-0 items-center gap-0.5 whitespace-nowrap lg:flex xl:gap-1">
            <ToolsMenu key={pathname} pathname={pathname} />
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} data-active={isActive(href)} className={navItem}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            {!hidePrimary && (primaryAction ? (
              <Button variant="dark" asChild className={cn(actionClasses, "max-sm:hidden")}><Link href={primaryAction.href}>{primaryAction.label}</Link></Button>
            ) : onChoose ? (
              <Button variant="dark" kbd={openKey} onClick={onChoose} className={cn(actionClasses, "max-sm:hidden lg:max-xl:[&>kbd]:hidden")}>Choose screenshots</Button>
            ) : (
              <Button variant="dark" asChild className={cn(actionClasses, "max-sm:hidden")}><Link href="/">Choose screenshots</Link></Button>
            ))}
            <button ref={mobileTrigger} type="button" className="inline-flex size-11 items-center justify-center rounded-md text-ink-2 hover:bg-surface-2 lg:hidden" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
              <Menu aria-hidden className="size-5" />
            </button>
          </div>
        </div>
        <BottomSheet open={open} onOpenChange={setOpen} title="Menu" returnFocusRef={mobileTrigger}>
          <nav aria-label="Mobile" className="mx-auto flex max-w-2xl flex-col gap-6">
            <div className="grid grid-cols-2 gap-1">
              {NAV.map(({ href, label }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={pathname === href ? "page" : undefined}
                  data-active={isActive(href)} className={navItem}>{label}</Link>
              ))}
            </div>
            <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
              <ToolGroups pathname={pathname} close={() => setOpen(false)} />
            </div>
          </nav>
        </BottomSheet>
      </header>
    <div id="main-content" tabIndex={-1} className="scroll-mt-[4.25rem]" />
    </>
  );
}
