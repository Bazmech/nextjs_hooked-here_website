export function isCountryCode(value: string) {
  return /^[A-Z]{2,3}$/.test(value);
}

export function normalizeCountryCode(value: string) {
  return value.trim().toUpperCase();
}
