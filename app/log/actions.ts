"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { catches, catchLogs } from "@/db/schema";
import { requireOwner } from "@/lib/auth";
import { catchImagePath, removeCatchImages, storeCatchImage } from "@/lib/blob";
import { getBranchKey } from "@/lib/branch";
import { withDb } from "@/lib/db";
import { parseCapturedAt, prepareCatchImage, type PreparedImage } from "@/lib/images";
import { MAX_UPLOAD_BYTES } from "@/lib/limits";
import { getCatch, getLog, listCatches } from "@/lib/queries";
import {
  publicCatchLogTag,
  publicListingMembershipChanged,
  publicLogPageTag,
} from "@/lib/public-catch-log";
import { reportError } from "@/lib/report";
import { createShareToken } from "@/lib/share";
import type { ActionState } from "@/lib/types";
import {
  cleanName,
  cleanOptionalText,
  cleanPlaceName,
  cleanVisibility,
  cleanWebsiteUrl,
  readLocation,
} from "@/lib/validators";
import { isUuid } from "@/lib/ids";

function refreshLog(id: string, shareToken?: string) {
  revalidatePath("/log");
  revalidatePath(`/log/${id}`);
  revalidatePath(`/log/${id}/edit`);
  revalidatePath(`/log/${id}/catch`);
  if (shareToken) revalidatePath(`/s/${shareToken}`);
}

function refreshPublicListing() {
  updateTag(publicCatchLogTag(getBranchKey()));
  revalidatePath("/catchlog");
}

function refreshPublicLogPage(id: string) {
  updateTag(publicLogPageTag(getBranchKey(), id));
  revalidatePath(`/catchlog/${id}`);
}

function saveFailureMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/middleware|auth\(\)|signed out|unauthorized|forbidden|403/i.test(message)) {
    return "Your session expired. Sign in again, then add the photograph.";
  }
  if (/body|too large|payload|entity too large|413/i.test(message)) {
    return "That photograph was too large to upload. Try a smaller file.";
  }
  if (/blob|pathname|overwrite|quota|oidc|credential/i.test(message)) {
    return "The photograph store rejected the upload. Try again in a moment.";
  }
  return "The photograph could not be saved.";
}

async function readPhotograph(
  formData: FormData,
  required: boolean,
): Promise<{ error: string } | { prepared: PreparedImage | null }> {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    if (required) {
      return {
        error:
          "A photograph is required. If you already chose one, pick the file again and submit.",
      };
    }
    return { prepared: null };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: "Photographs need to be 15 MB or smaller." as const };
  }
  try {
    const prepared = await prepareCatchImage(Buffer.from(await file.arrayBuffer()));
    return { prepared };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "That photograph could not be processed.";
    return { error: message };
  }
}

export async function createLog(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const named = cleanName(formData.get("name"));
  if ("error" in named) return { ok: false, error: named.error };

  try {
    const owner = await requireOwner();
    const id = randomUUID();
    const shareToken = createShareToken();
    await withDb(async (db) => {
      await db.insert(catchLogs).values({
        id,
        branchKey: owner.branchKey,
        ownerId: owner.userId,
        ownerLabel: owner.label,
        name: named.name,
        visibility: "private",
        shareToken,
      });
    });
    revalidatePath("/log");
    redirect(`/log/${id}/edit`);
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error);
    return { ok: false, error: "The log could not be opened." };
  }
}

export async function updateLog(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const logId = String(formData.get("logId") ?? "");
  if (!isUuid(logId)) return { ok: false, error: "That log could not be found." };
  const named = cleanName(formData.get("name"));
  if ("error" in named) return { ok: false, error: named.error };
  const visibility = cleanVisibility(formData.get("visibility"));
  if ("error" in visibility) return { ok: false, error: visibility.error };
  const place = cleanPlaceName(formData.get("placeName"));
  if ("error" in place) return { ok: false, error: place.error };
  const website = cleanWebsiteUrl(formData.get("websiteUrl"));
  if ("error" in website) return { ok: false, error: website.error };

  try {
    const owner = await requireOwner();
    const before = await getLog(logId);
    const updated = await withDb(async (db) => {
      return db
        .update(catchLogs)
        .set({
          name: named.name,
          placeName: place.placeName,
          websiteUrl: website.websiteUrl,
          visibility: visibility.visibility,
          ownerLabel: owner.label,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(catchLogs.id, logId),
            eq(catchLogs.branchKey, owner.branchKey),
            eq(catchLogs.ownerId, owner.userId),
          ),
        )
        .returning({ shareToken: catchLogs.shareToken });
    });
    if (updated.length === 0) return { ok: false, error: "That log could not be found." };
    refreshLog(logId, updated[0]?.shareToken);
    if (publicListingMembershipChanged(before?.visibility, visibility.visibility)) {
      refreshPublicListing();
      refreshPublicLogPage(logId);
    }
    return { ok: true, nonce: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error);
    return { ok: false, error: "The log could not be saved." };
  }
}

export async function setLogImage(formData: FormData) {
  const logId = String(formData.get("logId") ?? "");
  const rawCatchId = String(formData.get("catchId") ?? "");
  if (!isUuid(logId)) return;
  const clearing = rawCatchId.length === 0;
  if (!clearing && !isUuid(rawCatchId)) return;

  const owner = await requireOwner();
  const log = await getLog(logId);
  if (!log || log.ownerId !== owner.userId) return;

  const nextCover = clearing ? null : rawCatchId;
  if (log.coverCatchId === nextCover) return;

  if (nextCover) {
    const existing = await getCatch(nextCover);
    if (!existing || existing.log.id !== logId || existing.log.ownerId !== owner.userId) return;
  }

  await withDb(async (db) => {
    await db
      .update(catchLogs)
      .set({ coverCatchId: nextCover, updatedAt: new Date() })
      .where(
        and(
          eq(catchLogs.id, logId),
          eq(catchLogs.branchKey, owner.branchKey),
          eq(catchLogs.ownerId, owner.userId),
        ),
      );
  });
  refreshLog(logId, log.shareToken);
}

export async function rotateShare(formData: FormData) {
  const logId = String(formData.get("logId") ?? "");
  if (!isUuid(logId)) return;
  const owner = await requireOwner();
  const current = await getLog(logId);
  if (!current || current.ownerId !== owner.userId) return;
  const shareToken = createShareToken();
  await withDb(async (db) => {
    await db
      .update(catchLogs)
      .set({ shareToken, updatedAt: new Date() })
      .where(
        and(
          eq(catchLogs.id, logId),
          eq(catchLogs.branchKey, owner.branchKey),
          eq(catchLogs.ownerId, owner.userId),
        ),
      );
  });
  refreshLog(logId, current.shareToken);
  refreshLog(logId, shareToken);
}

export async function deleteLog(formData: FormData) {
  const logId = String(formData.get("logId") ?? "");
  if (!isUuid(logId)) return;
  const owner = await requireOwner();
  const log = await getLog(logId);
  if (!log || log.ownerId !== owner.userId) return;
  const photos = await listCatches(logId);
  await withDb(async (db) => {
    await db
      .delete(catchLogs)
      .where(
        and(
          eq(catchLogs.id, logId),
          eq(catchLogs.branchKey, owner.branchKey),
          eq(catchLogs.ownerId, owner.userId),
        ),
      );
  });
  await removeCatchImages(photos.map((photo) => photo.imagePathname)).catch((error) => {
    void reportError(error);
  });
  refreshLog(logId, log.shareToken);
  if (publicListingMembershipChanged(log.visibility, null)) {
    refreshPublicListing();
    refreshPublicLogPage(logId);
  }
  redirect("/log");
}

export async function addCatch(
  logId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(logId)) return { ok: false, error: "That log could not be found." };
  const title = cleanOptionalText(formData.get("title"), 120, "The title");
  if ("error" in title) return { ok: false, error: title.error };
  const description = cleanOptionalText(formData.get("description"), 2000, "The note");
  if ("error" in description) return { ok: false, error: description.error };

  try {
    const owner = await requireOwner();
    const log = await getLog(logId);
    if (!log || log.ownerId !== owner.userId) {
      return { ok: false, error: "That log could not be found." };
    }
    const upload = await readPhotograph(formData, true);
    if ("error" in upload) return { ok: false, error: upload.error };
    if (!upload.prepared) return { ok: false, error: "A photograph is required." };

    const location = readLocation(formData, upload.prepared);
    if ("error" in location) return { ok: false, error: location.error };

    const catchId = randomUUID();
    const pathname = catchImagePath(logId, catchId, owner.branchKey);
    await storeCatchImage(pathname, upload.prepared.buffer);
    try {
      await withDb(async (db) => {
        await db.insert(catches).values({
          id: catchId,
          branchKey: owner.branchKey,
          logId,
          imagePathname: pathname,
          title: title.text,
          description: description.text,
          latitude: location.latitude,
          longitude: location.longitude,
          capturedAt:
            upload.prepared?.capturedAt ?? parseCapturedAt(formData.get("capturedAt")),
        });
        await db
          .update(catchLogs)
          .set({ updatedAt: new Date(), ownerLabel: owner.label })
          .where(and(eq(catchLogs.id, logId), eq(catchLogs.branchKey, owner.branchKey)));
      });
    } catch (error) {
      await removeCatchImages([pathname]).catch(() => undefined);
      throw error;
    }
    refreshLog(logId, log.shareToken);
    return { ok: true, nonce: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error);
    return { ok: false, error: saveFailureMessage(error) };
  }
}

export async function updateCatch(
  logId: string,
  catchId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!isUuid(logId) || !isUuid(catchId)) {
    return { ok: false, error: "That photograph could not be found." };
  }
  const title = cleanOptionalText(formData.get("title"), 120, "The title");
  if ("error" in title) return { ok: false, error: title.error };
  const description = cleanOptionalText(formData.get("description"), 2000, "The note");
  if ("error" in description) return { ok: false, error: description.error };

  try {
    const owner = await requireOwner();
    const existing = await getCatch(catchId);
    if (!existing || existing.log.id !== logId || existing.log.ownerId !== owner.userId) {
      return { ok: false, error: "That photograph could not be found." };
    }

    const upload = await readPhotograph(formData, false);
    if ("error" in upload) return { ok: false, error: upload.error };
    const exif = upload.prepared ?? { latitude: null, longitude: null };
    const location = readLocation(formData, exif);
    if ("error" in location) return { ok: false, error: location.error };

    let pathname = existing.catch.imagePathname;
    let uploadedPath: string | null = null;
    if (upload.prepared) {
      uploadedPath = catchImagePath(logId, randomUUID(), owner.branchKey);
      await storeCatchImage(uploadedPath, upload.prepared.buffer);
      pathname = uploadedPath;
    }

    try {
      await withDb(async (db) => {
        await db
          .update(catches)
          .set({
            imagePathname: pathname,
            title: title.text,
            description: description.text,
            latitude: location.latitude,
            longitude: location.longitude,
            capturedAt: upload.prepared
              ? (upload.prepared.capturedAt ??
                parseCapturedAt(formData.get("capturedAt")) ??
                existing.catch.capturedAt)
              : existing.catch.capturedAt,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(catches.id, catchId),
              eq(catches.logId, logId),
              eq(catches.branchKey, owner.branchKey),
            ),
          );
        await db
          .update(catchLogs)
          .set({ updatedAt: new Date() })
          .where(eq(catchLogs.id, logId));
      });
    } catch (error) {
      if (uploadedPath) await removeCatchImages([uploadedPath]).catch(() => undefined);
      throw error;
    }

    if (uploadedPath && uploadedPath !== existing.catch.imagePathname) {
      await removeCatchImages([existing.catch.imagePathname]).catch((error) => {
        void reportError(error);
      });
    }
    refreshLog(logId, existing.log.shareToken);
    revalidatePath(`/log/${logId}/catch/${catchId}`);
    return { ok: true, nonce: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error);
    return { ok: false, error: saveFailureMessage(error) };
  }
}

export async function deleteCatch(formData: FormData) {
  const logId = String(formData.get("logId") ?? "");
  const catchId = String(formData.get("catchId") ?? "");
  if (!isUuid(logId) || !isUuid(catchId)) return;
  const owner = await requireOwner();
  const existing = await getCatch(catchId);
  if (!existing || existing.log.id !== logId || existing.log.ownerId !== owner.userId) return;
  await withDb(async (db) => {
    await db
      .delete(catches)
      .where(
        and(
          eq(catches.id, catchId),
          eq(catches.logId, logId),
          eq(catches.branchKey, owner.branchKey),
        ),
      );
    await db
      .update(catchLogs)
      .set({
        updatedAt: new Date(),
        ...(existing.log.coverCatchId === catchId ? { coverCatchId: null } : {}),
      })
      .where(eq(catchLogs.id, logId));
  });
  await removeCatchImages([existing.catch.imagePathname]).catch((error) => {
    void reportError(error);
  });
  refreshLog(logId, existing.log.shareToken);
  redirect(`/log/${logId}/edit`);
}
