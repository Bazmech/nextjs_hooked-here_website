"use client";

import { useEffect, useLayoutEffect } from "react";
import { Fraunces, Outfit } from "next/font/google";
import { StatusPage } from "@/components/status-page";
import { applyDocumentTheme } from "@/components/theme-boot";
import { Wordmark } from "@/components/wordmark";
import { errorDigest } from "@/lib/error-digest";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = errorDigest(error);

  useLayoutEffect(() => {
    applyDocumentTheme();
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    void import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
  }, [error]);

  return (
    <html
      lang="en-GB"
      className={`${fraunces.variable} ${outfit.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Something went wrong · Hooked Here</title>
      </head>
      <body>
        <main id="content">
          <StatusPage
            kicker="500"
            title="Something went wrong."
            lede="Hooked Here could not open. Trying again often clears a temporary fault. If it keeps happening, go back home and open the page from there."
            note={digest ? `Reference ${digest}` : undefined}
            brand={<Wordmark reload />}
            actions={
              <>
                <button className="btn" type="button" onClick={() => retry()}>
                  Try again
                </button>
                {/* Root layout has failed, so this has to load the document again. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a className="btn btn-quiet" href="/">
                  Home
                </a>
              </>
            }
          />
        </main>
      </body>
    </html>
  );
}
