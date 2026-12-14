import "server-only";

export function captionConfigured() {
  return Boolean(process.env.AI_GATEWAY_API_KEY?.trim());
}
