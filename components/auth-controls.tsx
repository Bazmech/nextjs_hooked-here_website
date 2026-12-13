import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

export function AuthControls() {
  return (
    <Suspense fallback={<span className="muted">…</span>}>
      <Show when="signed-out">
        <Link href="/sign-in">Sign in</Link>
        <Link href="/sign-up">Register</Link>
      </Show>
      <Show when="signed-in">
        <Link href="/log">Your logs</Link>
        <span className="nav-account">
          <UserButton />
        </span>
      </Show>
    </Suspense>
  );
}
