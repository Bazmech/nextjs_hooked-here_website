import { auth } from "@clerk/nextjs/server";
import { captionConfigured } from "@/lib/caption-config";
import type { CaptionResult } from "@/lib/caption";
import { describeCatchImage } from "@/lib/describe-image";
import { captionPreview, PhotographError } from "@/lib/images";
import { clerkConfigured } from "@/lib/clerk-config";
import { MAX_UPLOAD_BYTES } from "@/lib/limits";
import { reportError } from "@/lib/report";

export const maxDuration = 30;

function result(body: CaptionResult, status = 200) {
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  if (!clerkConfigured()) {
    return result({ status: "error", title: "", description: "" }, 401);
  }

  let userId: string | null = null;
  try {
    userId = (await auth()).userId;
  } catch (error) {
    await reportError(error);
    return result({ status: "error", title: "", description: "" }, 401);
  }
  if (!userId) {
    return result({ status: "error", title: "", description: "" }, 401);
  }

  if (!captionConfigured()) {
    return result({ status: "unconfigured", title: "", description: "" });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return result(
      { status: "error", title: "", description: "", error: "That photograph could not be read." },
      400,
    );
  }

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return result(
      { status: "error", title: "", description: "", error: "A photograph is required." },
      400,
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return result(
      {
        status: "error",
        title: "",
        description: "",
        error: "Photographs need to be 15 MB or smaller.",
      },
      400,
    );
  }

  try {
    const preview = await captionPreview(Buffer.from(await file.arrayBuffer()));
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const caption = await describeCatchImage(preview, request.signal);
    const status = caption.title || caption.description ? "ok" : "empty";
    return result({ status, ...caption });
  } catch (error) {
    if (request.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
      return new Response(null, { status: 499 });
    }
    if (error instanceof PhotographError) {
      return result({ status: "error", title: "", description: "", error: error.message }, 400);
    }
    await reportError(error);
    return result({ status: "error", title: "", description: "" });
  }
}
