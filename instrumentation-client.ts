const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  void import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      dsn,
      tracesSampleRate: 0.1,
    });
  });
}

export function onRouterTransitionStart(...args: unknown[]) {
  if (!dsn) return;
  void import("@sentry/nextjs").then((Sentry) => {
    const start = Sentry.captureRouterTransitionStart as (...values: unknown[]) => void;
    start(...args);
  });
}
