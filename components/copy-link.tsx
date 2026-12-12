"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [label, setLabel] = useState("Copy link");

  return (
    <button
      type="button"
      className="btn btn-brass btn-small"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setLabel("Copied");
        } catch {
          setLabel("Copy the address above");
        }
        window.setTimeout(() => setLabel("Copy link"), 2000);
      }}
    >
      {label}
    </button>
  );
}
