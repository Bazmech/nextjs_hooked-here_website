"use client";

import { useLayoutEffect } from "react";

export function applyDocumentTheme() {
  try {
    const stored = localStorage.getItem("hooked-here-theme");
    const theme =
      stored === "light" || stored === "dark"
        ? stored
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
  } catch {
    // Storage can be blocked. The page stays on the default paper.
  }
}

export function ThemeBoot() {
  useLayoutEffect(() => {
    applyDocumentTheme();
  }, []);
  return null;
}
