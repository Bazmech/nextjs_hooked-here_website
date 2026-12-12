"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { rotateShare } from "@/app/log/actions";

function Chevron() {
  return (
    <svg className="menu-chevron" viewBox="0 0 12 8" aria-hidden="true" focusable="false">
      <path
        d="M1 1.25 6 6.25 11 1.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Menu({
  label,
  open,
  onOpenChange,
  children,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();

    function onPointerDown(event: PointerEvent) {
      const root = rootRef.current?.parentElement;
      if (root?.contains(event.target as Node)) return;
      onOpenChange(false);
    }

    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (rootRef.current?.querySelector("dialog[open]")) return;
      onOpenChange(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  function onPanelKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("dialog")) return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role='menuitem']")];
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (items.length === 0) return;
    const target = event.target as HTMLElement;
    if (event.key === " " && target.tagName === "A" && target.getAttribute("role") === "menuitem") {
      event.preventDefault();
      target.click();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(current + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[current <= 0 ? items.length - 1 : current - 1]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  return (
    <div className="menu" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-quiet menu-trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={panelId}
        onClick={() => onOpenChange(!open)}
      >
        {label}
        <Chevron />
      </button>
      {open ? (
        <div
          id={panelId}
          className="menu-panel"
          role="menu"
          aria-label={label}
          onKeyDown={onPanelKeyDown}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

function ShareMenu({
  url,
  logId,
  open,
  onOpenChange,
}: {
  url: string;
  logId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [copyLabel, setCopyLabel] = useState("Copy link");
  const [showUrl, setShowUrl] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setShowUrl(false);
      setCopyLabel("Copied");
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopyLabel("Copy link"), 2000);
    } catch {
      setCopyLabel("Copy the address");
      setShowUrl(true);
    }
  }

  return (
    <Menu label="Share" open={open} onOpenChange={onOpenChange}>
      <button type="button" className="menu-item" role="menuitem" onClick={copy}>
        {copyLabel}
      </button>
      {showUrl ? <p className="menu-note">{url}</p> : null}
      <form action={rotateShare}>
        <input type="hidden" name="logId" value={logId} />
        <ConfirmButton
          triggerClassName="menu-item"
          tone="quiet"
          title="Rotate the share link?"
          message="The current address will stop working."
          confirm="Rotate now"
        >
          Rotate link
        </ConfirmButton>
      </form>
    </Menu>
  );
}

function ExportMenu({
  logId,
  open,
  onOpenChange,
}: {
  logId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Menu label="Export" open={open} onOpenChange={onOpenChange}>
      <a className="menu-item" role="menuitem" href={`/log/${logId}/download`} download onClick={() => onOpenChange(false)}>
        JSON
      </a>
      <a
        className="menu-item"
        role="menuitem"
        href={`/log/${logId}/download?format=csv`}
        download
        onClick={() => onOpenChange(false)}
      >
        CSV
      </a>
    </Menu>
  );
}

export function LogActions({ url, logId }: { url: string; logId: string }) {
  const [open, setOpen] = useState<"share" | "export" | null>(null);
  const openShare = useCallback((next: boolean) => setOpen(next ? "share" : null), []);
  const openExport = useCallback((next: boolean) => setOpen(next ? "export" : null), []);

  return (
    <div className="log-actions">
      <ShareMenu key={url} url={url} logId={logId} open={open === "share"} onOpenChange={openShare} />
      <ExportMenu logId={logId} open={open === "export"} onOpenChange={openExport} />
    </div>
  );
}
