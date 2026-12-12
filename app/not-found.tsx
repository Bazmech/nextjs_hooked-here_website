import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <p className="kicker">Missing</p>
      <h1>Nothing on that peg.</h1>
      <p className="lede">That log is private, the link has been rotated, or it never existed.</p>
      <Link className="btn" href="/catchlog">
        Back to the catch log
      </Link>
    </div>
  );
}
