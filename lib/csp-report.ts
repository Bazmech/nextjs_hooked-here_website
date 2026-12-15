/**
 * Browsers post CSP violations to /csp-report. Onsleek is a browser extension:
 * it calls api.onsleek.ai and injects a data: font. Those reports are dropped
 * here so they never reach Sentry. The policy still blocks them.
 */

const ONSLEEK_HOST = "onsleek.ai";

export type CspReportForward = {
  action: "forward";
  body: string;
  contentType: "application/csp-report" | "application/reports+json";
};

export type CspReportDecision = CspReportForward | { action: "drop" };

export function isCspReportContentType(header: string | null): boolean {
  const type = header?.split(";")[0]?.trim().toLowerCase() ?? "";
  return type === "application/csp-report" || type === "application/reports+json";
}

export function isOnsleekCspViolation(input: {
  blockedUri: string;
  effectiveDirective: string;
}): boolean {
  if (isOnsleekUrl(input.blockedUri)) return true;
  const blocked = input.blockedUri.trim().toLowerCase();
  const dataFont = blocked === "data" || blocked.startsWith("data:");
  return dataFont && directiveName(input.effectiveDirective) === "font-src";
}

export function filterCspReportPayload(payload: unknown): CspReportDecision {
  if (isLegacyReport(payload)) {
    if (isOnsleekCspViolation(legacyFields(payload["csp-report"]))) return { action: "drop" };
    return {
      action: "forward",
      body: JSON.stringify(payload),
      contentType: "application/csp-report",
    };
  }

  if (!Array.isArray(payload)) return { action: "drop" };

  const kept = payload.filter((item) => {
    if (!isReportingApiItem(item)) return false;
    return !isOnsleekCspViolation(reportingApiFields(item.body));
  });
  if (kept.length === 0) return { action: "drop" };
  return {
    action: "forward",
    body: JSON.stringify(kept),
    contentType: "application/reports+json",
  };
}

function isOnsleekUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  return host === ONSLEEK_HOST || host.endsWith(`.${ONSLEEK_HOST}`);
}

function directiveName(value: string): string {
  return value.trim().toLowerCase().split(/\s+/)[0] ?? "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringField(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === "string" ? value : "";
}

function isLegacyReport(payload: unknown): payload is { "csp-report": Record<string, unknown> } {
  if (!isRecord(payload)) return false;
  return isRecord(payload["csp-report"]);
}

function isReportingApiItem(item: unknown): item is { body: Record<string, unknown> } {
  if (!isRecord(item) || item.type !== "csp-violation" || !isRecord(item.body)) return false;
  return true;
}

function legacyFields(report: Record<string, unknown>) {
  return {
    blockedUri: stringField(report, "blocked-uri"),
    effectiveDirective:
      stringField(report, "effective-directive") || stringField(report, "violated-directive"),
  };
}

function reportingApiFields(body: Record<string, unknown>) {
  return {
    blockedUri: stringField(body, "blockedURL") || stringField(body, "blocked-uri"),
    effectiveDirective:
      stringField(body, "effectiveDirective") ||
      stringField(body, "effective-directive") ||
      stringField(body, "violatedDirective") ||
      stringField(body, "violated-directive"),
  };
}
