/**
 * Response headers for every route.
 *
 * The content security policy is enforced. Browsers report violations to
 * /csp-report, which forwards them to Sentry after dropping the Onsleek
 * extension. Nonces are not used: a nonce is new on every request, and this
 * app prerenders a static shell.
 */

export const CSP_REPORT_PATH = "/csp-report";

export type SecurityHeader = {
  key: string;
  value: string;
};

export type SecurityHeaderEnv = {
  nodeEnv?: string;
  vercelEnv?: string;
  sentryDsn?: string;
  clerkPublishableKey?: string;
  release?: string;
};

const REPORT_GROUP = "csp-endpoint";

export function securityHeaders(env: SecurityHeaderEnv = {}): SecurityHeader[] {
  const report = sentrySecurityReport(env.sentryDsn, {
    environment: env.vercelEnv || env.nodeEnv,
    release: env.release,
  });
  const clerkOrigin = clerkFrontendApiOrigin(env.clerkPublishableKey);
  const reportPath = report ? CSP_REPORT_PATH : null;
  const headers: SecurityHeader[] = [
    {
      key: "Content-Security-Policy",
      value: contentSecurityPolicy({
        nodeEnv: env.nodeEnv,
        vercelEnv: env.vercelEnv,
        clerkOrigin,
        sentryOrigin: report?.origin ?? null,
        reportUrl: reportPath,
      }),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Older browsers ignore frame-ancestors and honor this instead.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    // Clerk's social sign-in opens a popup that must be able to return.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  ];

  if (env.nodeEnv !== "development") {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    });
  }

  if (reportPath) {
    headers.push(
      {
        key: "Reporting-Endpoints",
        value: `${REPORT_GROUP}="${reportPath}"`,
      },
      {
        key: "Report-To",
        value: JSON.stringify({
          group: REPORT_GROUP,
          max_age: 10886400,
          endpoints: [{ url: reportPath }],
          include_subdomains: true,
        }),
      },
    );
  }

  for (const header of headers) {
    if (/[\r\n]/.test(header.key) || /[\r\n]/.test(header.value)) {
      throw new Error(`Refusing to set ${header.key}: header value contains a line break.`);
    }
  }

  return headers;
}

export function clerkFrontendApiOrigin(publishableKey: string | undefined): string | null {
  const key = publishableKey?.trim() ?? "";
  if (!/^pk_(test|live)_[A-Za-z0-9+/_-]+={0,2}$/.test(key)) return null;
  const encoded = key.split("_")[2];
  if (!encoded) return null;
  let decoded: string;
  try {
    decoded = Buffer.from(encoded, "base64").toString("utf8");
  } catch {
    return null;
  }
  if (!decoded.endsWith("$") || decoded.slice(0, -1).includes("$")) return null;
  const host = decoded.slice(0, -1);
  if (!isHostname(host)) return null;
  return `https://${host}`;
}

export function sentrySecurityReport(
  dsn: string | undefined,
  fields: { environment?: string; release?: string } = {},
): { url: string; origin: string } | null {
  const raw = dsn?.trim();
  if (!raw || /[\r\n]/.test(raw)) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  const projectId = parsed.pathname.split("/").filter(Boolean);
  if (projectId.length !== 1 || !/^\d+$/.test(projectId[0])) return null;
  if (!/^[A-Za-z0-9]+$/.test(parsed.username)) return null;
  if (!isHostname(parsed.hostname)) return null;

  const endpoint = new URL(`https://${parsed.host}/api/${projectId[0]}/security/`);
  endpoint.searchParams.set("sentry_key", parsed.username);
  const environment = sentryField(fields.environment);
  const release = sentryField(fields.release);
  if (environment) endpoint.searchParams.set("sentry_environment", environment);
  if (release) endpoint.searchParams.set("sentry_release", release);
  if (/[\r\n]/.test(endpoint.toString())) return null;
  return { url: endpoint.toString(), origin: endpoint.origin };
}

function contentSecurityPolicy(input: {
  nodeEnv?: string;
  vercelEnv?: string;
  clerkOrigin: string | null;
  sentryOrigin: string | null;
  reportUrl: string | null;
}) {
  const development = input.nodeEnv === "development";
  const preview = input.vercelEnv === "preview";
  const clerk = input.clerkOrigin;

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${sources([
      "'self'",
      "'unsafe-inline'",
      development && "'unsafe-eval'",
      clerk,
      "https://challenges.cloudflare.com",
      "https://*.protect.clerk.com",
      development && "https://va.vercel-scripts.com",
      preview && "https://vercel.live",
    ])}`,
    "script-src-attr 'none'",
    `style-src ${sources(["'self'", "'unsafe-inline'", preview && "https://vercel.live"])}`,
    `img-src ${sources([
      "'self'",
      "blob:",
      "data:",
      "https://img.clerk.com",
      clerk,
      "https://tiles.openfreemap.org",
      // Raster fallback when WebGL2 is unavailable (MapLibre cannot render).
      "https://tile.openstreetmap.org",
      preview && "https://vercel.live",
      preview && "https://vercel.com",
    ])}`,
    `font-src ${sources([
      "'self'",
      preview && "https://vercel.live",
      preview && "https://assets.vercel.com",
    ])}`,
    `connect-src ${sources([
      "'self'",
      clerk,
      "https://clerk-telemetry.com",
      "https://*.clerk-telemetry.com",
      // Abuse-protection hosts answer on ports other than 443.
      "https://*.protect.clerk.com:*",
      "https://img.clerk.com",
      "https://tiles.openfreemap.org",
      input.sentryOrigin,
      development && "https://va.vercel-scripts.com",
      development && "https://vitals.vercel-insights.com",
      preview && "https://vercel.live",
      preview && "wss://ws-us3.pusher.com",
    ])}`,
    "worker-src 'self' blob:",
    `frame-src ${sources([
      "'self'",
      clerk,
      "https://challenges.cloudflare.com",
      "https://*.protect.clerk.com",
      preview && "https://vercel.live",
    ])}`,
  ];

  // Local `next dev` is plain HTTP, so this upgrade would break asset loads.
  if (!development) {
    directives.push("upgrade-insecure-requests");
  }

  if (input.reportUrl) {
    directives.push(`report-uri ${input.reportUrl}`, `report-to ${REPORT_GROUP}`);
  }

  return directives.join("; ");
}

function sources(values: Array<string | false | null | undefined>) {
  const unique: string[] = [];
  for (const value of values) {
    if (!value || unique.includes(value)) continue;
    unique.push(value);
  }
  return unique.join(" ");
}

function sentryField(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || trimmed === "None" || trimmed.length > 64) return null;
  if (/[\r\n\s/]/.test(trimmed)) return null;
  return trimmed;
}

function isHostname(value: string) {
  if (value.length > 253 || !value.includes(".")) return false;
  return value.split(".").every((label) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}
