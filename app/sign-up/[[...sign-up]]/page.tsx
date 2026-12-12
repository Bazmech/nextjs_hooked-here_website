import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { clerkConfigured } from "@/lib/clerk-config";

export const metadata: Metadata = {
  title: "Register",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  if (!clerkConfigured()) {
    return (
      <section className="page">
        <div className="auth-frame">
          <h1>Register</h1>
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
        <Suspense fallback={<p>Opening registration…</p>}>
          <SignUp />
        </Suspense>
      </div>
    </div>
  );
}
