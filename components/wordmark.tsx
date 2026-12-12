import Link from "next/link";
import type { ReactNode } from "react";

function Mark() {
  return (
    <>
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#1e4d56" />
        <path
          d="M9 8.5h9.2a5.6 5.6 0 0 1 0 11.2H13"
          fill="none"
          stroke="#e0b15a"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M13 19.7v2.6a2.4 2.4 0 0 0 2.4 2.4h.2"
          fill="none"
          stroke="#e0b15a"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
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
