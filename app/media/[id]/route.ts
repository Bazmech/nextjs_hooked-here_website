import { timingSafeEqual } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { readCatchImage } from "@/lib/blob";
import { clerkConfigured } from "@/lib/clerk-config";
import { databaseConfigured } from "@/lib/db";
import { isUuid } from "@/lib/ids";
import { getCatch } from "@/lib/queries";

function sameToken(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isUuid(id) || !databaseConfigured()) return new Response(null, { status: 404 });

  const row = await getCatch(id);
  if (!row) return new Response(null, { status: 404 });

  const token = new URL(request.url).searchParams.get("t");
  let userId: string | null = null;
  if (clerkConfigured()) {
    try {
      const session = await auth();
      userId = session.userId;
    } catch {
      // Missing clerkMiddleware context (e.g. unmatched asset 404) must not 500 the image.
      userId = null;
    }
  }

  const allowed =
    row.log.visibility === "public" ||
    userId === row.log.ownerId ||
    (token != null && sameToken(token, row.log.shareToken));

  if (!allowed) return new Response(null, { status: 404 });

  try {
    const stored = await readCatchImage(row.catch.imagePathname);
    if (!stored || stored.statusCode !== 200 || !stored.stream) {
      return new Response(null, { status: 404 });
    }
    return new Response(stored.stream, {
      headers: {
        "Content-Type": stored.blob.contentType || "image/webp",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control":
          row.log.visibility === "public" ? "public, max-age=86400" : "private, max-age=3600",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
