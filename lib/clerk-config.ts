export function clerkPublishableKey() {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ?? "";
}

export function clerkConfigured() {
  return Boolean(clerkPublishableKey() && process.env.CLERK_SECRET_KEY?.trim());
}
