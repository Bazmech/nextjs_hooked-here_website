import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getBranchKey } from "@/lib/branch";
import { clerkConfigured } from "@/lib/clerk-config";

export async function requireOwner() {
  if (!clerkConfigured()) redirect("/sign-in");
  const { userId } = await auth.protect();
  const user = await currentUser();
  const label =
    user?.username ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Angler";
  return { userId, label, branchKey: getBranchKey() };
}
