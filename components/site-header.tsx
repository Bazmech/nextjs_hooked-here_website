import Link from "next/link";
import { AuthControls } from "@/components/auth-controls";
import { ThemeToggle } from "@/components/theme-toggle";
import { clerkConfigured } from "@/lib/clerk-config";

export function SiteHeader() {
  const ready = clerkConfigured();
  return (
    <header className="site-header">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="header-inner">
        <Link href="/" className="wordmark">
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
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <Link href="/catchlog">Catch log</Link>
          {ready ? (
            <AuthControls />
          ) : (
            <Link href="/sign-in">Sign in</Link>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
