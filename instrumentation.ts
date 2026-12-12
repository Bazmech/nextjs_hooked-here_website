import type { InstrumentationOnRequestError } from "next/dist/server/instrumentation/types";

function sentryDsn() {
  return process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || "";
}

export async function register() {
  const dsn = sentryDsn();
  if (!dsn) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.init({
    dsn,
    tracesSampleRate: 0.1,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
  });
}

export const onRequestError: InstrumentationOnRequestError = async (error, request, context) => {
  const dsn = sentryDsn();
  if (!dsn) return;
  const Sentry = await import("@sentry/nextjs");
  await Sentry.captureRequestError(error, request, context);
};
