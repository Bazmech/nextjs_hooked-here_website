import Link from "next/link";
import { getBranchKey } from "@/lib/branch";

export function SiteFooter() {
  const showBranch = process.env.VERCEL_ENV !== "production";
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <p style={{ margin: 0 }}>Hooked Here keeps the photograph with the place.</p>
          <nav className="footer-links" aria-label="Footer">
            <Link href="/spots">Fishing spots</Link>
            <Link href="/clubs">Clubs</Link>
            <Link href="/catchlog">Public catch log</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>
        {showBranch ? <p className="branch-note">This bank: {getBranchKey()}</p> : null}
      </div>
    </footer>
  );
}
