"use client";

import { useEffect } from "react";
import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { errorDigest } from "@/lib/error-digest";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = errorDigest(error);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
  }, [error]);

  return (
    <>
      <title>Something went wrong · Hooked Here</title>
      <StatusPage
        kicker="500"
        title="Something went wrong."
        lede="Hooked Here could not finish loading this page. Trying again often clears a temporary fault."
        note={digest ? `Reference ${digest}` : undefined}
        actions={
          <>
            <button className="btn" type="button" onClick={() => retry()}>
              Try again
            </button>
          <Link className="btn btn-quiet" href="/">
            Home
          </Link>
          </>
        }
      />
    </>
  );
}
