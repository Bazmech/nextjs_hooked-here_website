"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

export function RegionOverlay({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") router.push("/spots");
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [router]);

  return (
    <div className="region-overlay">
      <button
        type="button"
        className="region-overlay-dismiss"
        aria-label="Close and return to fishing spots"
        onClick={() => router.push("/spots")}
      />
      <div
        ref={dialogRef}
        className="region-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="region-sheet-title"
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
