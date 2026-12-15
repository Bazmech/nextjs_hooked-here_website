import { filterCspReportPayload, isCspReportContentType } from "@/lib/csp-report";
import { reportError } from "@/lib/report";
import { sentrySecurityReport } from "@/lib/security-headers";

const MAX_BYTES = 256 * 1024;

function empty() {
  return new Response(null, { status: 204 });
}

export async function POST(request: Request) {
  if (!isCspReportContentType(request.headers.get("content-type"))) return empty();

  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BYTES) return empty();

  let text: string;
  try {
    text = await request.text();
  } catch {
    return empty();
  }
  if (text.length > MAX_BYTES) return empty();

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return empty();
  }

  const decision = filterCspReportPayload(payload);
  if (decision.action !== "forward") return empty();

  const target = sentrySecurityReport(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN, {
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV,
    release: process.env.VERCEL_GIT_COMMIT_SHA,
  });
  if (!target) return empty();

  try {
    const response = await fetch(target.url, {
      method: "POST",
      headers: { "content-type": decision.contentType },
      body: decision.body,
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      await reportError(new Error(`CSP report forward failed (${response.status})`));
    }
  } catch (error) {
    await reportError(error);
  }

  return empty();
}
