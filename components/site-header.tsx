import Link from "next/link";
import { AuthControls } from "@/components/auth-controls";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { clerkConfigured } from "@/lib/clerk-config";

export function SiteHeader() {
  const ready = clerkConfigured();
  return (
    <header className="site-header">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <div className="header-inner">
        <Wordmark />
        <nav className="nav-links" aria-label="Primary">
          <Link href="/spots">Fishing spots</Link>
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
