"use client";

import { useFormStatus } from "react-dom";
import { useState } from "react";

export function ConfirmButton({
  children,
  confirm,
  tone = "danger",
}: {
  children: string;
  confirm: string;
  tone?: "danger" | "quiet";
}) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  const className = `btn btn-small ${tone === "danger" ? "btn-danger" : "btn-quiet"}`;

  if (!armed) {
    return (
      <button type="button" className={className} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }

  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? "Working…" : confirm}
    </button>
  );
}
