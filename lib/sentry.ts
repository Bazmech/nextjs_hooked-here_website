export function sentryOptions() {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || undefined;
  return {
    dsn,
    enabled: Boolean(dsn),
    tracesSampleRate: process.env.NODE_ENV === "development" ? 1 : 0.1,
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
    ...(process.env.VERCEL_GIT_COMMIT_SHA ? { release: process.env.VERCEL_GIT_COMMIT_SHA } : {}),
  };
}
