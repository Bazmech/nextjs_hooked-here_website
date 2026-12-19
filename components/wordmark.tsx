import Link from "next/link";
import type { ReactNode } from "react";
import { HOOK_MARK_BRASS, HOOK_MARK_TEAL, HOOK_PATH } from "@/lib/hook-mark";

function Mark() {
  return (
    <>
      <svg width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill={HOOK_MARK_TEAL} />
        <path fill={HOOK_MARK_BRASS} d={HOOK_PATH} />
      </svg>
      <span>
        Hooked <em>Here</em>
      </span>
    </>
  );
}

export function Wordmark({ href = "/", reload = false }: { href?: string; reload?: boolean }) {
  const mark: ReactNode = <Mark />;
  if (reload) {
    return (
      <a className="wordmark" href={href}>
        {mark}
      </a>
    );
  }
  return (
    <Link className="wordmark" href={href}>
      {mark}
    </Link>
  );
}
