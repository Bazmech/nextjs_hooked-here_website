"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

const COMPACT_NAV = "(max-width: 860px)";

function FishingBurger({ open }: { open: boolean }) {
  return (
    <svg
      className={open ? "fish-burger is-open" : "fish-burger"}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="splash" cx="16" cy="19" r="3.4" />
      <path className="ripple r1" d="M5 15.2 Q16 16.55 27 15.2" />
      <path className="ripple r2" d="M5 20.15 Q16 21.5 27 20.15" />
      <path className="ripple r3" d="M5 25.1 Q16 26.45 27 25.1" />
      <path className="stem" d="M16 11.15 V13.9" />
      <g className="tackle">
        <path className="leader" d="M16 11.15 V16.2" />
        <path className="hook" d="M16 16.2 H22.5 A4.35 4.35 0 0 0 22.5 24.9 H14.35" />
        <path className="point" d="M14.35 24.9 V26.7 A1.75 1.75 0 0 0 16.1 28.45" />
      </g>
      <g className="bobber">
        <circle className="eyelet" cx="16" cy="1.55" r="0.85" />
        <path className="tie" d="M16 2.4 V3.7" />
        <g clipPath="url(#fish-burger-float)">
          <rect className="bobber-top" x="11.2" y="3.2" width="9.6" height="4.3" />
          <rect className="bobber-band" x="11.2" y="7.05" width="9.6" height="0.85" />
          <rect className="bobber-bottom" x="11.2" y="7.4" width="9.6" height="4.4" />
        </g>
      </g>
      <defs>
        <clipPath id="fish-burger-float">
          <ellipse cx="16" cy="7.35" rx="3.15" ry="3.55" />
        </clipPath>
      </defs>
    </svg>
  );
}

export function SiteNav({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const media = window.matchMedia(COMPACT_NAV);
    const onChange = () => {
      if (!media.matches) setOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const header = document.querySelector(".site-header");
    document.body.classList.add("nav-open");

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        if (header?.contains(document.activeElement) && document.activeElement !== buttonRef.current) {
          buttonRef.current?.focus();
        }
        return;
      }
      if (event.key !== "Tab" || !header) return;
      const items = [...header.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter(
        (item) => item.getClientRects().length > 0,
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && header.contains(active);
      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function onClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".nav-toggle")) return;
      if (target.closest(".nav-scrim") || target.closest(".site-header a") || !target.closest(".site-header")) {
        setOpen(false);
      }
    }

    function onPopState() {
      setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.body.classList.remove("nav-open");
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPopState);
    };
  }, [open]);

  return (
    <>
      <div className="header-tools">
        <button
          ref={buttonRef}
          type="button"
          className={open ? "nav-toggle is-open" : "nav-toggle"}
          aria-expanded={open}
          aria-controls="primary-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <FishingBurger open={open} />
        </button>
        <nav id="primary-nav" className={open ? "nav-links is-open" : "nav-links"} aria-label="Primary">
          {children}
        </nav>
        <ThemeToggle />
      </div>
      {open ? (
        <div
          className="nav-scrim"
          aria-hidden="true"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
