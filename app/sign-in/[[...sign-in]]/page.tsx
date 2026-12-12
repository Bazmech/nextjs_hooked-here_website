import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { clerkConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  if (!clerkConfigured()) {
    return (
      <section className="page">
        <div className="auth-frame">
          <h1>Sign in</h1>
          <p>
            Clerk is wired up, and this environment does not have
            NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY yet. Add both to the Vercel
            project, then redeploy.
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="page">
      <div className="auth-frame">
        <Suspense fallback={<p>Opening sign in…</p>}>
          <SignIn />
        </Suspense>
      </div>
    </div>
  );
}
