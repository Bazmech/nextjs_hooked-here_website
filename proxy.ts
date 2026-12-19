import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { clerkConfigured } from "@/lib/clerk-config";

/**
 * Export clerkMiddleware directly so Next.js can pass a real waitUntil.
 * The previous wrapper voided waitUntil, which breaks Clerk handshakes and
 * leaves later server actions without AuthStatus headers.
 */
const withClerk = clerkMiddleware({
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
});

export default clerkConfigured()
  ? withClerk
  : function proxy() {
      return NextResponse.next();
    };

export const config = {
  matcher: [
    // Skip only Next internals. Missing static-looking paths still render the
    // app shell, and <Show> in the header calls auth(), which throws unless
    // clerkMiddleware ran for that request.
    "/((?!_next/static|_next/image).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
