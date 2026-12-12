import Link from "next/link";
import { getBranchKey } from "@/lib/branch";

export function SiteFooter() {
  const showBranch = process.env.VERCEL_ENV !== "production";
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p style={{ margin: 0 }}>
          Hooked Here keeps the photograph with the place.{" "}
          <Link href="/catchlog">Public catch log</Link>
        </p>
        {showBranch ? <p className="branch-note">This bank: {getBranchKey()}</p> : null}
      </div>
    </footer>
  );
}
