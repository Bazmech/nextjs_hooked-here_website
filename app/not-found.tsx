import type { Metadata } from "next";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";

export const metadata: Metadata = {
  title: "Page not found",
  description:
    "That address is not a page on Hooked Here. A log link can also land here when the log is private, the share link has been rotated, or it never existed.",
};

export default function NotFound() {
  return (
    <StatusPage
      kicker="404"
      title="Nothing on that peg."
      lede="There is no page at this address. If you were opening a log, it may be private, the share link may have been rotated, or it may never have existed."
      actions={
        <>
          <Link className="btn" href="/">
            Home
          </Link>
          <Link className="btn btn-quiet" href="/catchlog">
            Public catch log
          </Link>
        </>
      }
    />
  );
}
