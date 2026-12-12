import { randomBytes } from "node:crypto";

export function createShareToken() {
  return randomBytes(18).toString("base64url");
}

export function isShareToken(value: string) {
  return /^[A-Za-z0-9_-]{20,40}$/.test(value);
}
